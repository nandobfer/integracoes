import { type IntegrationDefinition } from "../../core/definition";
import { type CronJobConfig, type CronJobDeclaration } from "../../core/crons";
/**
 * Integração Crons: o agendador interno do app (liga/desliga, URL base interna, segredo das rotas
 * HTTP e as rotinas). As rotinas internas são declaradas pelos adaptadores (`cronJobs`); a rotina
 * nativa de verificação de status das integrações vem daqui.
 */
export declare const CRONS_ID = "crons";
export interface CronsValues {
    schedulerEnabled: boolean;
    internalBaseUrl?: string;
    jobs: CronJobConfig[];
    cronSecret?: string;
    [key: string]: unknown;
}
export declare const HEALTH_CHECK_JOB: CronJobDeclaration;
/**
 * `cronSecretDescription`: texto do campo do segredo (ex.: "Bearer exigido pelas rotas /api/routines/*").
 * `jobs`: rotinas declaradas aqui, na ordem em que aparecem em Crons (a primeira declaração de cada id vale).
 */
export declare function cronsIntegration(options?: {
    cronSecretDescription?: string;
    internalBaseUrlPlaceholder?: string;
    jobs?: readonly CronJobDeclaration[];
} & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
