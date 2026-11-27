import { IntegrationDefinition } from '../modules/core/definition.js';
import '../modules/core/crons.js';
import '../modules/core/schedule.js';
import '../modules/core/fields.js';

/** Integração GitHub: token de acesso e URL da API. O que o app faz com os repositórios é extensão do app. */
declare const GITHUB_INTEGRATION_ID = "github";
declare const GITHUB_DEFAULT_API_URL = "https://api.github.com";
interface GithubValues {
    apiUrl: string;
    token?: string;
    [key: string]: unknown;
}
declare function githubIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { GITHUB_DEFAULT_API_URL, GITHUB_INTEGRATION_ID, type GithubValues, githubIntegration };
