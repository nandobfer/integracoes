import { Schedule } from './schedule.js';

/**
 * Rotinas do agendador interno (integração Crons). Cada rotina interna é DECLARADA por um adaptador
 * (`jobs` da parte de servidor + `cronJobs` da definição pura); a tela só liga, desliga e ajusta o
 * agendamento. As capacidades (`scope`, `retentionDays`, integração ativável) vêm da declaração da
 * rotina, nunca de ids fixos no núcleo.
 */
type CronJobKind = "http" | "internal";
/** Escopo de varredura das rotinas que aceitam escolher (`capabilities.scope`). */
type CronJobScope = "pending" | "all";
interface CronJobConfig {
    id: string;
    label: string;
    kind: CronJobKind;
    /** Somente `http`: rota da própria aplicação chamada com `Bearer CRON_SECRET`. */
    path?: string;
    schedule: Schedule;
    enabled: boolean;
    /** Somente rotinas com `capabilities.scope`. `pending` = só o que falta/está desatualizado. */
    scope?: CronJobScope;
    /** Somente rotinas com `capabilities.retentionDays`: dias sem interação (X). */
    retentionDays?: number;
}
interface CronJobCapabilities {
    /** A rotina deixa escolher o escopo (`scope`); `help` explica as opções na tela. */
    readonly scope?: boolean | {
        readonly help: string;
    };
    /** A rotina aceita `retentionDays` (limpezas por dias sem interação); `help` explica a regra na tela. */
    readonly retentionDays?: boolean | {
        readonly help: string;
    };
    /** Rotina de uma integração ativável (campo `active`): some de Crons com ela desativada. */
    readonly integration?: string;
}
/** Rotina interna declarada por um adaptador: o padrão (como aparece em Crons) + as capacidades. */
interface CronJobDeclaration {
    readonly job: CronJobConfig;
    readonly capabilities?: CronJobCapabilities;
}
/** Dias sem interação padrão das rotinas de limpeza. */
declare const DEFAULT_SESSION_RETENTION_DAYS = 30;
declare const SESSION_RETENTION_DAYS_MIN = 1;
declare const SESSION_RETENTION_DAYS_MAX = 3650;
/** Dias efetivos da rotina (`retentionDays` salvo ou o padrão). */
declare function jobRetentionDays(job: Pick<CronJobConfig, "retentionDays">): number;
/** Opções de escopo da rotina (`scope`). */
declare const CRON_JOB_SCOPE_OPTIONS: readonly [{
    readonly value: "pending";
    readonly label: "Só pendentes";
}, {
    readonly value: "all";
    readonly label: "Todas";
}];
/** Id da rotina nativa de verificação de status das integrações. */
declare const HEALTH_CHECK_JOB_ID = "integrations-health-check";
declare const DEFAULT_SCOPE_HELP = "\u201CS\u00F3 pendentes\u201D processa apenas o que falta ou est\u00E1 desatualizado; \u201CTodas\u201D reprocessa todo o escopo.";
declare const DEFAULT_RETENTION_HELP = "Remove o que est\u00E1 sem intera\u00E7\u00E3o h\u00E1 esse n\u00FAmero de dias.";
/** Texto de ajuda de uma capacidade (o declarado ou o padrão). */
declare function capabilityHelp(capability: boolean | {
    readonly help: string;
} | undefined, fallback: string): string;

export { CRON_JOB_SCOPE_OPTIONS, type CronJobCapabilities, type CronJobConfig, type CronJobDeclaration, type CronJobKind, type CronJobScope, DEFAULT_RETENTION_HELP, DEFAULT_SCOPE_HELP, DEFAULT_SESSION_RETENTION_DAYS, HEALTH_CHECK_JOB_ID, SESSION_RETENTION_DAYS_MAX, SESSION_RETENTION_DAYS_MIN, capabilityHelp, jobRetentionDays };
