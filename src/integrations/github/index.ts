import { defineIntegration, type IntegrationDefinition } from "../../core/definition"

/** Integração GitHub: token de acesso e URL da API. O que o app faz com os repositórios é extensão do app. */

export const GITHUB_INTEGRATION_ID = "github"
export const GITHUB_DEFAULT_API_URL = "https://api.github.com"

export interface GithubValues {
    apiUrl: string
    token?: string
    [key: string]: unknown
}

export function githubIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineIntegration({
        id: GITHUB_INTEGRATION_ID,
        name: "GitHub",
        description: "Repositórios, issues e pull requests pela API do GitHub",
        defaultEnvironment: "externo",
        streamsDebugOverPusher: true,
        publicFields: [
            {
                key: "apiUrl",
                label: "URL da API",
                description: "GitHub.com usa https://api.github.com",
                kind: "url",
                defaultValue: GITHUB_DEFAULT_API_URL,
                placeholder: GITHUB_DEFAULT_API_URL,
                required: true,
            },
        ],
        secretFields: [
            {
                key: "token",
                label: "Token de acesso (PAT)",
                description: "Fine-grained: Issues (leitura e escrita), Contents, Pull requests e Metadata (leitura). Clássico: escopo repo.",
                required: true,
            },
        ],
        ...overrides,
    })
}
