import type { CronJobConfig } from "../../core/crons";
import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/** Padrão das rotinas: as declaradas no registro (na ordem do registro). */
export declare function defaultCronJobs(): CronJobConfig[];
/**
 * Rotinas internas são do código (não se criam nem se removem na tela, só se ligam/desligam): as que
 * faltam na lista salva entram com o padrão, para uma rotina nova aparecer também em quem já salvou; as internas salvas
 * que nenhuma integração declara mais (rotina removida do código) saem da lista.
 */
export declare function withBuiltInJobs(jobs: unknown): CronJobConfig[];
/** Teste de conexão: segredo + estado do agendador. `routesLabel`: as rotas protegidas pelo segredo (ex.: `/api/routines/*`). */
export declare const createCronsTester: (routesLabel?: string) => IntegrationTester;
export declare const testCrons: IntegrationTester;
export declare function cronsServer(options?: {
    routesLabel?: string;
} & Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
