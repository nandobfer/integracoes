import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"
import { MODELS_DEV_DEFAULT_CATALOG_URL } from "./catalog"

/**
 * Integração "Preços de modelos (models.dev)" (subpath `/models-dev`) — parte PURA: a definição e a leitura do
 * catálogo público de preços. A busca com cópia em memória e no banco (`ai_price_catalogs`) fica em `./server`.
 */

export * from "./catalog"

export const MODELS_DEV_INTEGRATION_ID = "models_dev"

export interface ModelsDevValues {
    apiUrl: string
    [key: string]: unknown
}

export function modelsDevIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: MODELS_DEV_INTEGRATION_ID,
        name: "Preços de modelos (models.dev)",
        description: "Catálogo público de preços por modelo (Anthropic, OpenAI, Gemini) para o custo de tabela",
        streamsDebugOverPusher: true,
        publicFields: [{ key: "apiUrl", label: "URL do catálogo", description: "JSON com os modelos e os preços por 1M de tokens", kind: "url", defaultValue: MODELS_DEV_DEFAULT_CATALOG_URL, placeholder: MODELS_DEV_DEFAULT_CATALOG_URL, required: true }],
        secretFields: [],
        ...overrides,
    })
}
