import { I as IntegrationServerAdapter } from '../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../modules/server/tester.js';
import { GithubValues } from './index.js';
import '../modules/core/crons.js';
import '../modules/core/schedule.js';
import '../modules/core/definition.js';
import '../modules/core/fields.js';
import '../modules/core/registry.js';
import '../modules/server/secret-box.js';
import '../modules/server/store-types.js';
import '../modules/core/log-format.js';

/** Cabeçalhos da API REST do GitHub com o token da integração. `userAgent`: nome do app consumidor. */
declare function githubHeaders(token: string, userAgent?: string): Record<string, string>;
/** URL base da API (sem barra final). */
declare function githubApiBase(values: Pick<GithubValues, "apiUrl">): string;
/** Teste de conexão: token válido (GET /user), escopos, limite de uso. */
declare function createGithubTester(options?: {
    userAgent?: string;
}): IntegrationTester;
declare function githubServer(options?: {
    userAgent?: string;
} & Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { createGithubTester, githubApiBase, githubHeaders, githubServer };
