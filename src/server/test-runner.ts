import { persistence } from "./persistence"
import { integrationDebugChannel, INTEGRATION_STATUS_EVENT, isActivatable } from "../core/definition"
import type { IntegrationLogLevel } from "../core/log-format"
import { INTEGRATION_UNTESTED_MESSAGE, type IntegrationHealthDto, type IntegrationStatusEvent } from "../core/dto"
import { getIntegrationConfig } from "./config"
import { integrationDebug } from "./debug"
import { activeRegistry, getDefinition, serverAdapterFor } from "./registry-runtime"
import { runtime } from "./runtime"
import type { IntegrationTester, TestEmit } from "./tester"

/** Tempo máximo de um teste completo, somando todas as etapas. */
export const INTEGRATION_TEST_TIMEOUT_MS = 60_000

/** Espera antes de repetir um teste que falhou (`retries`), para uma falha passageira não virar status vermelho. */
export const INTEGRATION_TEST_RETRY_DELAY_MS = 5_000

export interface IntegrationTestResult {
    ok: boolean
    warn?: boolean
    latencyMs: number
    message: string
    /** A integração não tem teste de conexão: nada foi testado nem gravado (estado neutro, não é falha). */
    untested?: boolean
}

interface RunOptions {
    emit?: TestEmit
    source: "manual" | "scheduler"
    signal?: AbortSignal
    /** Repetições depois de uma falha (rotina periódica); o status só é gravado no fim. */
    retries?: number
    retryDelayMs?: number
    testers?: Partial<Record<string, IntegrationTester>>
}

async function testerFor(id: string): Promise<IntegrationTester | null> {
    const def = await getDefinition(id)
    return (def && serverAdapterFor(def)?.tester) || null
}

/**
 * Executa o teste de conexão de uma integração e grava o resultado como status atual.
 *
 * O mesmo caminho atende o botão "Testar conexão" (stream para o modal) e o health check
 * periódico do agendador (sem stream). Cada linha também vai para o debug da integração,
 * então quem acompanha o console da integração vê o teste acontecendo.
 */
export async function runIntegrationTest(id: string, options: RunOptions): Promise<IntegrationTestResult> {
    const tester = options.testers?.[id] ?? (await testerFor(id))
    const dbg = integrationDebug(id)
    // Sem teste de conexão: não marca andamento nem grava status (a falta de teste não é falha).
    if (!tester) {
        options.emit?.("info", INTEGRATION_UNTESTED_MESSAGE)
        return { ok: false, untested: true, latencyMs: 0, message: INTEGRATION_UNTESTED_MESSAGE }
    }
    const startedAt = Date.now()
    const signal = AbortSignal.any([AbortSignal.timeout(INTEGRATION_TEST_TIMEOUT_MS), ...(options.signal ? [options.signal] : [])])

    const emit: TestEmit = (level: IntegrationLogLevel, message: string) => {
        options.emit?.(level, message)
        dbg[level === "error" ? "warn" : level](`[teste] ${message}`)
    }

    await markRunning(id, options.source)

    let result: IntegrationTestResult
    let retriesLeft = Math.max(0, options.retries ?? 0)
    emit("info", options.source === "manual" ? "Iniciando teste de conexão" : "Verificação periódica de status")
    for (;;) {
        try {
            const outcome = await tester({ id, emit, signal })
            const warn = typeof outcome !== "string"
            const message = warn ? outcome.message : outcome
            result = { ok: true, warn, latencyMs: Date.now() - startedAt, message }
            emit(warn ? "warn" : "success", `${message} (${result.latencyMs} ms)`)
            break
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            if (retriesLeft > 0 && !signal.aborted) {
                retriesLeft--
                emit("warn", `${message}: tentando novamente`)
                if (await waitRetry(options.retryDelayMs ?? INTEGRATION_TEST_RETRY_DELAY_MS, signal)) continue
            }
            result = { ok: false, latencyMs: Date.now() - startedAt, message }
            options.emit?.("error", message)
            dbg.error(`[teste] ${message}`)
            break
        }
    }

    const health = await saveStatus(id, result, options.source)
    await publishStatus({ id, checking: false, health })
    return result
}

/** Espera a repetição; `false` se o teste foi cancelado ou estourou o tempo no meio. */
function waitRetry(ms: number, signal: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
        if (signal.aborted) return resolve(false)
        const timer = setTimeout(() => {
            signal.removeEventListener("abort", onAbort)
            resolve(true)
        }, ms)
        const onAbort = () => {
            clearTimeout(timer)
            resolve(false)
        }
        signal.addEventListener("abort", onAbort, { once: true })
    })
}


/**
 * Marca o teste como em andamento (bolinha azul girando) e avisa as telas abertas. Gravado no
 * banco para que o modo sem realtime (polling) também veja; `toHealth` ignora marcações velhas
 * (instância que caiu no meio do teste).
 */
async function markRunning(id: string, source: "manual" | "scheduler") {
    try {
        await (await persistence()).statuses.markRunning(id, source, new Date())
    } catch (error) {
        runtime().logger.warn({ err: error, integrationId: id }, "[integrations] Falha ao marcar teste em andamento")
    }
    await publishStatus({ id, checking: true })
}

async function saveStatus(id: string, result: IntegrationTestResult, source: "manual" | "scheduler"): Promise<IntegrationHealthDto> {
    const health: IntegrationHealthDto = {
        status: !result.ok ? "error" : result.warn ? "warn" : "ok",
        latencyMs: result.latencyMs,
        message: result.message.slice(0, 500),
        checkedAt: new Date().toISOString(),
        source,
        checking: false,
    }
    try {
        await (await persistence()).statuses.save(id, { status: health.status, latencyMs: health.latencyMs, message: health.message, checkedAt: new Date(health.checkedAt!), source })
    } catch (error) {
        runtime().logger.warn({ err: error, integrationId: id }, "[integrations] Falha ao gravar status da integração")
    }
    return health
}

/** Publica `status-updated` no canal privado da integração. Realtime ausente ou com falha nunca quebra o teste. */
async function publishStatus(event: IntegrationStatusEvent) {
    try {
        const realtime = runtime().realtime
        if (!realtime) return
        if (realtime.isConfigured && !(await realtime.isConfigured())) return
        await realtime.trigger(integrationDebugChannel(event.id), INTEGRATION_STATUS_EVENT, event)
    } catch (error) {
        runtime().logger.warn({ err: error, integrationId: event.id }, "[integrations] Falha ao publicar status no realtime")
    }
}

/** Integrações ativáveis (campo público `active`) desativadas e as sem teste de conexão ficam fora do teste periódico. */
async function healthCheckQueue(testers: RunOptions["testers"] = {}): Promise<string[]> {
    const ids: string[] = []
    for (const def of (await activeRegistry()).all()) {
        if (!testers?.[def.id] && !serverAdapterFor(def)?.tester) continue
        if (isActivatable(def)) {
            const values = (await getIntegrationConfig(def.id).catch(() => null)) as Record<string, unknown> | null
            if (values?.active !== true) continue
        }
        ids.push(def.id)
    }
    return ids
}

/**
 * Health check periódico: todas as integrações (menos as desativadas), em paralelo limitado. Uma
 * falha é repetida uma vez antes de gravar o status vermelho (falha passageira não bloqueia nada).
 */
export async function runAllIntegrationHealthChecks(concurrency = 3, options: Pick<RunOptions, "testers"> = {}): Promise<Record<string, IntegrationTestResult>> {
    const queue = await healthCheckQueue(options.testers)
    const results: Record<string, IntegrationTestResult> = {}
    async function worker() {
        for (let id = queue.shift(); id; id = queue.shift()) {
            results[id] = await runIntegrationTest(id, { source: "scheduler", retries: 1, testers: options.testers })
        }
    }
    await Promise.all(Array.from({ length: concurrency }, worker))
    return results
}
