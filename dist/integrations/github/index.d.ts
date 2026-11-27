import { type IntegrationDefinition } from "../../core/definition";
/** Integração GitHub: token de acesso e URL da API. O que o app faz com os repositórios é extensão do app. */
export declare const GITHUB_INTEGRATION_ID = "github";
export declare const GITHUB_DEFAULT_API_URL = "https://api.github.com";
export interface GithubValues {
    apiUrl: string;
    token?: string;
    [key: string]: unknown;
}
export declare function githubIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
