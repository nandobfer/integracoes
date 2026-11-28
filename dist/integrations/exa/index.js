import { defineLibraryIntegration } from "../../core/definition.js";
/**
 * Integração "Exa.ai" (subpath `/exa`) — parte PURA: a definição (o segredo `apiKey`) e os tipos da busca. O cliente
 * HTTP e o teste ficam em `./server`; o card "Onde é usado" em `./react`.
 */
export const EXA_INTEGRATION_ID = "exa";
export const EXA_BASE_URL = "https://api.exa.ai";
export function exaIntegration(overrides = {}) {
    return defineLibraryIntegration({
        id: EXA_INTEGRATION_ID,
        name: "Exa.ai",
        description: "Motor de busca na web",
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [{ key: "apiKey", label: "API key", description: "Chave do Exa.ai (dashboard.exa.ai › API Keys)", env: ["EXA_API_KEY"], required: true }],
        ...overrides,
    });
}
