import { defineIntegration, type IntegrationDefinition } from "../../core/definition"
import { HEALTH_CHECK_JOB_ID, type CronJobConfig, type CronJobDeclaration } from "../../core/crons"

/**
 * Integração Crons: o agendador interno do app (liga/desliga, URL base interna, segredo das rotas
 * HTTP e as rotinas). As rotinas internas são declaradas pelos adaptadores (`cronJobs`); a rotina
 * nativa de verificação de status das integrações vem daqui.
 */

export const CRONS_ID = "crons"

export interface CronsValues {
    schedulerEnabled: boolean
    internalBaseUrl?: string
    jobs: CronJobConfig[]
    cronSecret?: string
    [key: string]: unknown
}

export const HEALTH_CHECK_JOB: CronJobDeclaration = {
    job: { id: HEALTH_CHECK_JOB_ID, label: "Verificação de status das integrações", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true },
}

/**
 * `cronSecretDescription`: texto do campo do segredo (ex.: "Bearer exigido pelas rotas /api/routines/*").
 * `jobs`: rotinas declaradas aqui, na ordem em que aparecem em Crons (a primeira declaração de cada id vale).
 */
export function cronsIntegration(options: { cronSecretDescription?: string; internalBaseUrlPlaceholder?: string; jobs?: readonly CronJobDeclaration[] } & Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    const { cronSecretDescription = "Bearer exigido pelas rotas HTTP das rotinas", internalBaseUrlPlaceholder = "http://127.0.0.1:3000", jobs = [], ...overrides } = options
    // A verificação de status vem primeiro (ou onde o app a puser na lista); um id não se repete.
    const declared = [HEALTH_CHECK_JOB, ...jobs].filter((declaration, index, all) => all.findIndex((other) => other.job.id === declaration.job.id) === index)
    if (jobs.some((declaration) => declaration.job.id === HEALTH_CHECK_JOB.job.id)) declared.splice(0, declared.length, ...jobs)
    return defineIntegration({
        id: CRONS_ID,
        name: "Crons",
        description: "Rotinas agendadas executadas pelo próprio app",
        defaultEnvironment: "interno",
        streamsDebugOverPusher: true,
        publicFields: [
            { key: "schedulerEnabled", label: "Agendador ativo", description: "Desligado, nenhuma rotina é disparada", kind: "boolean", defaultValue: true },
            {
                key: "internalBaseUrl",
                label: "URL base interna",
                description: "Vazio usa http://127.0.0.1 na porta do processo",
                kind: "url",
                placeholder: internalBaseUrlPlaceholder,
            },
            { key: "jobs", label: "Rotinas", kind: "cron-jobs", defaultValue: declared.map((declaration) => declaration.job) },
        ],
        secretFields: [{ key: "cronSecret", label: "Cron secret", description: cronSecretDescription, env: ["CRON_SECRET"], required: true }],
        cronJobs: declared,
        ...overrides,
    })
}
