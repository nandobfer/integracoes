import { S as Schedule } from './schedule-nqa7kdJS.js';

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

export type { CronJobDeclaration as C, CronJobConfig as a, CronJobCapabilities as b };
