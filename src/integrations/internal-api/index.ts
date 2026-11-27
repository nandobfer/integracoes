import { defineIntegration, EXPLORER_INTERNAL_BASE_URL, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração API interna: documentação (OpenAPI servida pelo próprio app) e tokens de sistema dos
 * endpoints públicos. O caminho da especificação é do app; os tokens e o catálogo de escopos são
 * extensões do app (rotas e cards declarados no registro).
 */

export const INTERNAL_API_ID = "internal_api"

/** Evento de tela ao gerar, editar escopos ou revogar um token (`{ id }`). */
export const API_TOKENS_UPDATED_EVENT = "api-tokens-updated"

export function internalApiIntegration(options: { specPath: string } & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition {
    const { specPath, ...overrides } = options
    return defineIntegration({
        id: INTERNAL_API_ID,
        name: "API interna",
        description: "Documentação e tokens dos endpoints públicos do app (acesso por token)",
        defaultEnvironment: "interno",
        explorer: { baseUrlField: EXPLORER_INTERNAL_BASE_URL, authLabel: "Bearer com o token de sistema informado abaixo (não é salvo)" },
        managedSwaggerPath: specPath,
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        ...overrides,
    })
}
