import { IntegrationDefinition } from '../modules/core/definition.js';
import { CronJobConfig, CronJobDeclaration } from '../modules/core/crons.js';
import '../modules/core/fields.js';
import '../modules/core/schedule.js';

/**
 * Integração Crons: o agendador interno do app (liga/desliga, URL base interna, segredo das rotas
 * HTTP e as rotinas). As rotinas internas são declaradas pelos adaptadores (`cronJobs`); a rotina
 * nativa de verificação de status das integrações vem daqui.
 */
declare const CRONS_ID = "crons";
interface CronsValues {
    schedulerEnabled: boolean;
    internalBaseUrl?: string;
    jobs: CronJobConfig[];
    cronSecret?: string;
    [key: string]: unknown;
}
declare const HEALTH_CHECK_JOB: CronJobDeclaration;
/**
 * `cronSecretDescription`: texto do campo do segredo (ex.: "Bearer exigido pelas rotas /api/routines/*").
 * `jobs`: rotinas declaradas aqui, na ordem em que aparecem em Crons (a primeira declaração de cada id vale).
 */
declare function cronsIntegration(options?: {
    cronSecretDescription?: string;
    internalBaseUrlPlaceholder?: string;
    jobs?: readonly CronJobDeclaration[];
} & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { CRONS_ID, type CronsValues, HEALTH_CHECK_JOB, cronsIntegration };
