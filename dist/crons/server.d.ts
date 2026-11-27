import { CronJobConfig } from '../modules/core/crons.js';
import { I as IntegrationServerAdapter } from '../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../modules/server/tester.js';
import '../modules/core/schedule.js';
import '../modules/core/definition.js';
import '../modules/core/fields.js';
import '../modules/core/registry.js';
import '../modules/server/secret-box.js';
import '../modules/server/store-types.js';
import '../modules/core/log-format.js';

/** Padrão das rotinas: as declaradas no registro (na ordem do registro). */
declare function defaultCronJobs(): CronJobConfig[];
/**
 * Rotinas internas são do código (não se criam nem se removem na tela, só se ligam/desligam): as que
 * faltam na lista salva entram com o padrão, para uma rotina nova aparecer também em quem já salvou.
 */
declare function withBuiltInJobs(jobs: unknown): CronJobConfig[];
/** Teste de conexão: segredo + estado do agendador. `routesLabel`: as rotas protegidas pelo segredo (ex.: `/api/routines/*`). */
declare const createCronsTester: (routesLabel?: string) => IntegrationTester;
declare const testCrons: IntegrationTester;
declare function cronsServer(options?: {
    routesLabel?: string;
} & Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { createCronsTester, cronsServer, defaultCronJobs, testCrons, withBuiltInJobs };
