import { I as IntegrationTester, a as IntegrationServerAdapter } from '../adapter-wSD2wstm.js';
import { GithubValues } from './index.js';
import '../definition-CqogNkQ0.js';
import '../registry-Bv9WFcqU.js';
import '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';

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
