import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type GithubValues } from "./index";
/** Cabeçalhos da API REST do GitHub com o token da integração. `userAgent`: nome do app consumidor. */
export declare function githubHeaders(token: string, userAgent?: string): Record<string, string>;
/** URL base da API (sem barra final). */
export declare function githubApiBase(values: Pick<GithubValues, "apiUrl">): string;
/** Teste de conexão: token válido (GET /user), escopos, limite de uso. */
export declare function createGithubTester(options?: {
    userAgent?: string;
}): IntegrationTester;
export declare function githubServer(options?: {
    userAgent?: string;
} & Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
