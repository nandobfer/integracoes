import { persistence } from "../../server/persistence"
import type { CronJobConfig } from "../../core/crons"
import { describeSchedule } from "../../core/schedule"
import { getIntegrationConfig } from "../../server/config"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { runtime } from "../../server/runtime"
import { fail, type IntegrationTester } from "../../server/tester"
import { HEALTH_CHECK_JOB_ID } from "../../core/crons"
import { CRONS_ID, type CronsValues } from "./index"

/** Padrão das rotinas: as declaradas no registro (na ordem do registro). */
export function defaultCronJobs(): CronJobConfig[] {
    return runtime().registry.cronJobs().map((declaration) => declaration.job)
}

/**
 * Rotinas internas são do código (não se criam nem se removem na tela, só se ligam/desligam): as que
 * faltam na lista salva entram com o padrão, para uma rotina nova aparecer também em quem já salvou; as internas salvas
 * que nenhuma integração declara mais (rotina removida do código) saem da lista.
 */
export function withBuiltInJobs(jobs: unknown): CronJobConfig[] {
    const defaults = defaultCronJobs()
    if (!Array.isArray(jobs)) return defaults
    const saved = (jobs as CronJobConfig[]).filter((item) => item.kind !== "internal" || defaults.some((job) => job.id === item.id))
    const missing = defaults.filter((job) => job.kind === "internal" && !saved.some((item) => item.id === job.id))
    return missing.length ? [...saved, ...missing] : saved
}

/** Teste de conexão: segredo + estado do agendador. `routesLabel`: as rotas protegidas pelo segredo (ex.: `/api/routines/*`). */
export const createCronsTester = (routesLabel = "HTTP das rotinas"): IntegrationTester => async ({ emit }) => {
    const config = await getIntegrationConfig<CronsValues>(CRONS_ID)
    if (!config.cronSecret) fail(`Cron secret não configurado: as rotas ${routesLabel} recusarão toda chamada`)
    emit("success", "Cron secret configurado")
    emit("info", "Disparo: tick interno (processo persistente)")

    if (!config.schedulerEnabled) emit("warn", "Agendador desligado: nenhuma rotina será disparada")
    else emit("success", "Agendador ativo")

    const states = await (await persistence()).cronStates.list()
    const byId = new Map(states.map((state) => [state.jobId, state]))
    let failures = 0
    for (const job of config.jobs) {
        const state = byId.get(job.id)
        const next = state?.nextRunAt ? new Date(state.nextRunAt).toISOString() : "ainda não agendada"
        const status = state?.lastStatus === "error" ? "erro na última execução" : state?.lastStatus === "ok" ? "última execução OK" : "sem execuções"
        if (state?.lastStatus === "error") failures++
        emit(!job.enabled ? "info" : state?.lastStatus === "error" ? "warn" : "info", `• ${job.label}: ${job.enabled ? describeSchedule(job.schedule) : "desativada"} — ${status}; próxima: ${next}`)
    }
    if (!config.schedulerEnabled) fail("Agendador desligado")
    return failures > 0 ? `Agendador ativo; ${failures} rotina(s) com erro na última execução` : "Agendador ativo e rotinas em dia"
}

export const testCrons = createCronsTester()

export function cronsServer(options: { routesLabel?: string } & Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    const { routesLabel, ...extension } = options
    return defineIntegrationServer({
        id: CRONS_ID,
        tester: createCronsTester(routesLabel),
        ...extension,
        resolveValues: (values) => ({ ...values, jobs: withBuiltInJobs(values.jobs) }),
        jobs: {
            [HEALTH_CHECK_JOB_ID]: async () => {
                const { runAllIntegrationHealthChecks } = await import("../../server/test-runner")
                const results = await runAllIntegrationHealthChecks()
                const failing = Object.entries(results).filter(([, r]) => !r.ok).map(([id]) => id)
                return failing.length ? `Com falha: ${failing.join(", ")}` : "Todas as integrações OK"
            },
            ...(extension.jobs ?? {}),
        },
    })
}
