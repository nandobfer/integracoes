import { b as CronJobConfig } from '../definition-CqogNkQ0.js';
import { I as IntegrationTester, a as IntegrationServerAdapter } from '../adapter-wSD2wstm.js';
import '../registry-Bv9WFcqU.js';
import '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';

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
