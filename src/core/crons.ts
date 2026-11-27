import type { Schedule } from "./schedule"

/**
 * Rotinas do agendador interno (integração Crons). Cada rotina interna é DECLARADA por um adaptador
 * (`jobs` da parte de servidor + `cronJobs` da definição pura); a tela só liga, desliga e ajusta o
 * agendamento. As capacidades (`scope`, `retentionDays`, integração ativável) vêm da declaração da
 * rotina, nunca de ids fixos no núcleo.
 */

export type CronJobKind = "http" | "internal"

/** Escopo de varredura das rotinas que aceitam escolher (`capabilities.scope`). */
export type CronJobScope = "pending" | "all"

export interface CronJobConfig {
    id: string
    label: string
    kind: CronJobKind
    /** Somente `http`: rota da própria aplicação chamada com `Bearer CRON_SECRET`. */
    path?: string
    schedule: Schedule
    enabled: boolean
    /** Somente rotinas com `capabilities.scope`. `pending` = só o que falta/está desatualizado. */
    scope?: CronJobScope
    /** Somente rotinas com `capabilities.retentionDays`: dias sem interação (X). */
    retentionDays?: number
}

export interface CronJobCapabilities {
    /** A rotina deixa escolher o escopo (`scope`); `help` explica as opções na tela. */
    readonly scope?: boolean | { readonly help: string }
    /** A rotina aceita `retentionDays` (limpezas por dias sem interação); `help` explica a regra na tela. */
    readonly retentionDays?: boolean | { readonly help: string }
    /** Rotina de uma integração ativável (campo `active`): some de Crons com ela desativada. */
    readonly integration?: string
}

/** Rotina interna declarada por um adaptador: o padrão (como aparece em Crons) + as capacidades. */
export interface CronJobDeclaration {
    readonly job: CronJobConfig
    readonly capabilities?: CronJobCapabilities
}

/** Dias sem interação padrão das rotinas de limpeza. */
export const DEFAULT_SESSION_RETENTION_DAYS = 30
export const SESSION_RETENTION_DAYS_MIN = 1
export const SESSION_RETENTION_DAYS_MAX = 3650

/** Dias efetivos da rotina (`retentionDays` salvo ou o padrão). */
export function jobRetentionDays(job: Pick<CronJobConfig, "retentionDays">): number {
    const days = job.retentionDays
    return typeof days === "number" && Number.isInteger(days) && days >= SESSION_RETENTION_DAYS_MIN && days <= SESSION_RETENTION_DAYS_MAX ? days : DEFAULT_SESSION_RETENTION_DAYS
}

/** Opções de escopo da rotina (`scope`). */
export const CRON_JOB_SCOPE_OPTIONS = [
    { value: "pending", label: "Só pendentes" },
    { value: "all", label: "Todas" },
] as const satisfies readonly { value: CronJobScope; label: string }[]

/** Id da rotina nativa de verificação de status das integrações. */
export const HEALTH_CHECK_JOB_ID = "integrations-health-check"

export const DEFAULT_SCOPE_HELP = "“Só pendentes” processa apenas o que falta ou está desatualizado; “Todas” reprocessa todo o escopo."
export const DEFAULT_RETENTION_HELP = "Remove o que está sem interação há esse número de dias."

/** Texto de ajuda de uma capacidade (o declarado ou o padrão). */
export function capabilityHelp(capability: boolean | { readonly help: string } | undefined, fallback: string): string {
    return typeof capability === "object" ? capability.help : fallback
}
