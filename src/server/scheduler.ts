import { coreModels } from "./core-models"
import type { CronJobConfig } from "../core/crons"
import { isSecondsSchedule, nextRunAt, scheduleSignature, validateSchedule } from "../core/schedule"
import { CRONS_INTEGRATION_ID, getIntegrationConfig, getInternalBaseUrl } from "./config"
import { integrationDebug } from "./debug"
import { runtime } from "./runtime"

/**
 * Agendador interno dos crons.
 *
 * Um tick por minuto em CADA instância (processo Node). Para cada rotina ativa, a instância tenta
 * reivindicar atomicamente o lease no Mongo (`nextRunAt <= agora` e sem lease vigente);
 * somente quem vence executa. O `nextRunAt` já é avançado na reivindicação, então uma
 * execução lenta ou que falha não dispara de novo no minuto seguinte.
 *
 * Rotinas com intervalo em **segundos** (`{ type: "interval", seconds }`, ex.: recursos do servidor)
 * ficam fora desse tick: rodam no **tick rápido** (`runFastSchedulerTick`, a cada 10 s), com o mesmo
 * lease no Mongo, porém curto, e sem os ganchos pesados do tick de minuto.
 *
 * Numa instância com `isSchedulerDisabled()` (ex.: prévia que divide o banco com a original) o
 * agendador automático fica desligado: o tick periódico não inicia e os ticks (inclusive o sob demanda)
 * devolvem `skipped: "preview"`. Só o disparo manual ("Executar agora", `runJobNow`) roda.
 */

export const SCHEDULER_TICK_MS = 60_000
/** Tick rápido das rotinas em segundos (o menor intervalo aceito é igual a ele). */
export const FAST_SCHEDULER_TICK_MS = 10_000
/** Lease máximo de uma execução. Passado o prazo, outra instância pode assumir. */
export const JOB_LEASE_MS = 15 * 60_000
/** Lease das rotinas em segundos: uma leitura travada não segura a rotina por 15 min. */
export const FAST_JOB_LEASE_MS = 60_000

const leaseMsFor = (job: CronJobConfig) => (isSecondsSchedule(job.schedule) ? FAST_JOB_LEASE_MS : JOB_LEASE_MS)
const tickStepFor = (job: CronJobConfig) => (isSecondsSchedule(job.schedule) ? FAST_SCHEDULER_TICK_MS : SCHEDULER_TICK_MS)
const HTTP_JOB_TIMEOUT_MS = 10 * 60_000

const instance = () => runtime().instanceId ?? `pid-${process.pid}`
const dbg = integrationDebug(CRONS_INTEGRATION_ID)
const logger = {
    info: (obj: unknown, msg?: string) => runtime().logger.info(obj, msg),
    error: (obj: unknown, msg?: string) => runtime().logger.error(obj, msg),
}

interface CronsValues {
    schedulerEnabled: boolean
    jobs: CronJobConfig[]
    cronSecret?: string
}

const cronsConfig = () => getIntegrationConfig<CronsValues>(CRONS_INTEGRATION_ID)

async function cronStates() {
    await runtime().connect()
    return (await coreModels()).CronJobState
}

import type { InternalJobRunner } from "./adapter"
export type { InternalJobRunner }

const internalRunners = new Map<string, InternalJobRunner>()

/** Executor da rotina: o registrado à mão ou o declarado pelos adaptadores (vale em qualquer bundle do app). */
function runnerFor(id: string): InternalJobRunner | undefined {
    const registered = internalRunners.get(id)
    if (registered) return registered
    for (const adapter of runtime().adapters) {
        const runner = adapter.jobs?.[id]
        if (runner) return runner
    }
    return undefined
}

/** Registra (ou troca) o executor de uma rotina interna. Os adaptadores declaram os seus em `jobs`. */
export function registerInternalJob(id: string, runner: InternalJobRunner): void {
    internalRunners.set(id, runner)
}

/** O agendador automático está desligado nesta instância (ex.: prévia que divide o banco)? */
function schedulerDisabled(): boolean {
    return runtime().isSchedulerDisabled?.() === true
}

async function runHttpJob(job: CronJobConfig, cronSecret: string | undefined): Promise<string> {
    if (!job.path) throw new Error("Rotina HTTP sem caminho configurado")
    if (!cronSecret) throw new Error("Cron secret não configurado")
    const url = `${await getInternalBaseUrl()}${job.path}`
    dbg.request(`${job.label}: POST ${url}`)
    const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${cronSecret}` },
        cache: "no-store",
        signal: AbortSignal.timeout(HTTP_JOB_TIMEOUT_MS),
    })
    const text = await res.text().catch(() => "")
    dbg.response(`${job.label}: HTTP ${res.status}`, { body: text.slice(0, 1000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`)
    return `HTTP ${res.status}`
}

async function executeJob(job: CronJobConfig, cronSecret: string | undefined): Promise<string> {
    if (job.kind === "internal") {
        const runner = runnerFor(job.id)
        if (!runner) throw new Error(`Rotina interna "${job.id}" não registrada`)
        return (await runner(job)) ?? "OK"
    }
    return runHttpJob(job, cronSecret)
}

/**
 * Instante de referência do tick para (re)calcular `nextRunAt`: 1 ms antes do minuto atual.
 * O tick roda em hh:mm:01, então calcular "a partir de agora" pularia a rotina agendada para
 * o próprio minuto (edição para 08:51 processada às 08:51:01 cairia em amanhã). Não há
 * execução dupla: quem reivindica já avança `nextRunAt` a partir do instante real.
 */
export function tickReference(now: Date, step: number = SCHEDULER_TICK_MS): Date {
    return new Date(Math.floor(now.getTime() / step) * step - 1)
}

/**
 * Garante UM documento de estado por rotina e recalcula `nextRunAt` quando o agendamento foi
 * editado (em outra instância, ou antes de o salvamento recalcular).
 *
 * São duas operações de propósito: o upsert só cria (`$setOnInsert`) e o recálculo nunca faz
 * upsert. Um único upsert filtrando por `scheduleSignature: { $ne }` insere um documento novo
 * a cada tick quando o agendamento NÃO mudou. Corrida entre instâncias no upsert gera E11000
 * (índice único de `jobId`) — inofensivo, outra já criou.
 */
export async function syncJobState(job: CronJobConfig, now: Date): Promise<void> {
    const CronJobState = await cronStates()
    const signature = scheduleSignature(job.schedule)
    const reference = tickReference(now, tickStepFor(job))
    try {
        await CronJobState.updateOne(
            { jobId: job.id },
            // `jobId` entra no documento criado pela igualdade do filtro.
            { $setOnInsert: { scheduleSignature: signature, nextRunAt: nextRunAt(job.schedule, reference) } },
            { upsert: true },
        )
    } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error
    }
    const changed = await CronJobState.updateOne(
        { jobId: job.id, scheduleSignature: { $ne: signature } },
        { $set: { scheduleSignature: signature, nextRunAt: nextRunAt(job.schedule, reference) } },
    )
    if (changed.modifiedCount > 0) {
        dbg.step(`Agendamento de "${job.label}" alterado: próxima em ${nextRunAt(job.schedule, reference).toISOString()}`)
    }
}

/**
 * Recalcula já o `nextRunAt` das rotinas indicadas, a partir de `now` (instante do
 * salvamento). Chamado por `updateIntegration("crons")` para que a próxima execução reflita
 * a edição na hora — sem esperar o tick — e para que uma rotina religada não dispare de
 * imediato por um `nextRunAt` antigo. Uma execução em andamento não é afetada: o lease e o
 * `finishJob` não dependem de `nextRunAt`.
 */
export async function rescheduleJobs(jobs: CronJobConfig[], now: Date = new Date()): Promise<void> {
    const CronJobState = await cronStates()
    for (const job of jobs) {
        if (validateSchedule(job.schedule)) continue
        const next = nextRunAt(job.schedule, now)
        try {
            await CronJobState.updateOne(
                { jobId: job.id },
                { $set: { scheduleSignature: scheduleSignature(job.schedule), nextRunAt: next } },
                { upsert: true },
            )
        } catch (error) {
            if ((error as { code?: number }).code !== 11000) throw error
        }
        dbg.step(`Agendamento de "${job.label}" recalculado: próxima em ${next.toISOString()}`)
    }
}

async function claimJob(job: CronJobConfig, now: Date): Promise<boolean> {
    const CronJobState = await cronStates()
    const claimed = await CronJobState.findOneAndUpdate(
        {
            jobId: job.id,
            nextRunAt: { $lte: now },
            $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }],
        },
        {
            $set: {
                lockedUntil: new Date(now.getTime() + leaseMsFor(job)),
                lockedBy: instance(),
                lastRunAt: now,
                nextRunAt: nextRunAt(job.schedule, now),
            },
        },
        { new: true },
    )
    return claimed !== null
}

async function finishJob(jobId: string, status: "ok" | "error", startedAt: number, error?: string): Promise<void> {
    const CronJobState = await cronStates()
    await CronJobState.updateOne(
        { jobId, lockedBy: instance() },
        {
            $set: {
                lockedUntil: null,
                lockedBy: null,
                lastFinishedAt: new Date(),
                lastStatus: status,
                lastError: error ? error.slice(0, 1000) : null,
                lastDurationMs: Date.now() - startedAt,
            },
        },
    )
}

export class CronJobRunError extends Error {
    constructor(
        message: string,
        readonly status: 404 | 409,
    ) {
        super(message)
        this.name = "CronJobRunError"
    }
}

export interface ManualRunResult {
    ok: boolean
    message: string
    durationMs: number
}

/**
 * "Executar agora": executa uma rotina SALVA imediatamente, sem esperar o agendamento.
 *
 * Reivindica só o lease (nunca `nextRunAt`): a próxima execução agendada não muda. Com o lease
 * ocupado (execução em andamento em qualquer instância) recusa com 409. Funciona com a rotina
 * desativada e com o agendador desligado — a execução manual independe do agendamento.
 * Falha da rotina não lança: volta `ok: false` e fica gravada no estado, como no tick.
 */
export async function runJobNow(jobId: string, now: Date = new Date()): Promise<ManualRunResult> {
    const config = await cronsConfig()
    const job = config.jobs.find((candidate) => candidate.id === jobId)
    if (!job) throw new CronJobRunError("Rotina não encontrada. Salve as alterações antes de executar.", 404)

    registerBuiltInJobs()
    const CronJobState = await cronStates()
    try {
        await CronJobState.updateOne(
            { jobId: job.id },
            {
                $setOnInsert: {
                    scheduleSignature: scheduleSignature(job.schedule),
                    // Agendamento inválido é ignorado pelo tick; só precisa de um valor (campo obrigatório).
                    nextRunAt: validateSchedule(job.schedule) ? now : nextRunAt(job.schedule, now),
                },
            },
            { upsert: true },
        )
    } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error
    }

    const claimed = await CronJobState.findOneAndUpdate(
        { jobId: job.id, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
        { $set: { lockedUntil: new Date(now.getTime() + leaseMsFor(job)), lockedBy: instance(), lastRunAt: now } },
        { new: true },
    )
    if (!claimed) throw new CronJobRunError(`A rotina "${job.label}" já está em execução.`, 409)

    const startedAt = Date.now()
    dbg.step(`[manual] Executando "${job.label}"`, { jobId: job.id, instance: instance() })
    try {
        const message = await executeJob(job, config.cronSecret)
        await finishJob(job.id, "ok", startedAt)
        dbg.success(`[manual] "${job.label}" concluída em ${Date.now() - startedAt} ms`, { message })
        return { ok: true, message, durationMs: Date.now() - startedAt }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        await finishJob(job.id, "error", startedAt, message)
        dbg.error(`[manual] "${job.label}" falhou`, error)
        logger.error({ err: error, jobId: job.id }, "[scheduler] Execução manual de rotina falhou")
        return { ok: false, message, durationMs: Date.now() - startedAt }
    }
}

/** Sincroniza o estado, reivindica e executa a rotina vencida; `true` quando esta instância executou. */
async function runDueJob(job: CronJobConfig, now: Date, cronSecret: string | undefined): Promise<boolean> {
    await syncJobState(job, now)
    if (!(await claimJob(job, now))) return false
    const startedAt = Date.now()
    // Rotinas em segundos não poluem o debug a cada execução: só as falhas aparecem.
    const quiet = isSecondsSchedule(job.schedule)
    if (!quiet) dbg.step(`Executando "${job.label}"`, { jobId: job.id, instance: instance() })
    try {
        const message = await executeJob(job, cronSecret)
        await finishJob(job.id, "ok", startedAt)
        if (!quiet) dbg.success(`"${job.label}" concluída em ${Date.now() - startedAt} ms`, { message })
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        await finishJob(job.id, "error", startedAt, message)
        dbg.error(`"${job.label}" falhou`, error)
        logger.error({ err: error, jobId: job.id }, "[scheduler] Rotina agendada falhou")
    }
    return true
}

export interface TickResult {
    skipped?: "disabled" | "preview"
    executed: string[]
}

export async function runSchedulerTick(now: Date = new Date()): Promise<TickResult> {
    if (schedulerDisabled()) return { skipped: "preview", executed: [] }
    const config = await cronsConfig()
    if (!config.schedulerEnabled) return { skipped: "disabled", executed: [] }

    await cronStates()
    const executed: string[] = []

    for (const job of config.jobs) {
        // Rotinas em segundos rodam no tick rápido.
        if (!job.enabled || validateSchedule(job.schedule) || isSecondsSchedule(job.schedule)) continue
        if (await runDueJob(job, now, config.cronSecret)) executed.push(job.id)
    }

    // Ganchos do app a cada tick de minuto (ex.: no Opex, jobs do Agente Opex, túnel da Builder Machine, agentes rotineiros).
    for (const hook of runtime().schedulerTickHooks ?? []) {
        try {
            await hook.run(now)
        } catch (error) {
            logger.error({ err: error }, hook.failureMessage)
        }
    }

    return { executed }
}

/**
 * Tick rápido (a cada `FAST_SCHEDULER_TICK_MS`): só as rotinas ativas com intervalo em segundos. Mesmo
 * lease do tick de minuto (no máximo uma execução entre instâncias), sem os ganchos do tick de minuto.
 */
export async function runFastSchedulerTick(now: Date = new Date()): Promise<TickResult> {
    if (schedulerDisabled()) return { skipped: "preview", executed: [] }
    const config = await cronsConfig()
    if (!config.schedulerEnabled) return { skipped: "disabled", executed: [] }
    const jobs = config.jobs.filter((job) => job.enabled && isSecondsSchedule(job.schedule) && !validateSchedule(job.schedule))
    if (!jobs.length) return { executed: [] }
    await cronStates()
    const executed: string[] = []
    for (const job of jobs) if (await runDueJob(job, now, config.cronSecret)) executed.push(job.id)
    return { executed }
}

/**
 * Registra os executores das rotinas internas declaradas pelos adaptadores (`jobs`). Idempotente.
 * Chamado pelo tick periódico (`startCronScheduler`) e pelo disparo sob demanda.
 */
export function registerBuiltInJobs(): void {
    for (const adapter of runtime().adapters) {
        for (const [id, runner] of Object.entries(adapter.jobs ?? {})) {
            if (!internalRunners.has(id)) internalRunners.set(id, runner)
        }
    }
}

let started = false

/** Inicia o tick periódico. Idempotente; chamado em `instrumentation.ts`. */
export function startCronScheduler(): void {
    if (started) return
    started = true
    if (schedulerDisabled()) {
        logger.info({ instance: instance() }, "[scheduler] Agendador automático desligado nesta instância (prévia). As rotinas rodam só na instância original")
        return
    }
    logger.info({ instance: instance() }, "[scheduler] Agendador interno iniciado (liga/desliga em Integrações › Crons)")

    registerBuiltInJobs()

    const tick = () => {
        runSchedulerTick().catch((error) => logger.error({ err: error }, "[scheduler] Falha no tick do agendador"))
    }
    // Alinha ao início do próximo minuto para que "17:30" dispare às 17:30:0x.
    const delay = SCHEDULER_TICK_MS - (Date.now() % SCHEDULER_TICK_MS) + 1000
    const first = setTimeout(() => {
        tick()
        const interval = setInterval(tick, SCHEDULER_TICK_MS)
        interval.unref?.()
    }, delay)
    first.unref?.()

    // Tick rápido das rotinas em segundos; um tick lento não empilha outro por cima.
    let fastRunning = false
    const fastTick = () => {
        if (fastRunning) return
        fastRunning = true
        runFastSchedulerTick()
            .catch((error) => logger.error({ err: error }, "[scheduler] Falha no tick rápido do agendador"))
            .finally(() => {
                fastRunning = false
            })
    }
    const fastDelay = FAST_SCHEDULER_TICK_MS - (Date.now() % FAST_SCHEDULER_TICK_MS) + 1000
    const fastFirst = setTimeout(() => {
        fastTick()
        const interval = setInterval(fastTick, FAST_SCHEDULER_TICK_MS)
        interval.unref?.()
    }, fastDelay)
    fastFirst.unref?.()
}
