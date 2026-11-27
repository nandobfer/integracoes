import { defineIntegration } from "@nandobfer/integracoes"

/** Integração do próprio app: identidade, um campo público, um segredo e o teste. */
export const exemploIntegration = defineIntegration({
    id: "exemplo",
    name: "Exemplo",
    description: "Serviço de exemplo do app",
    defaultEnvironment: "externo",
    streamsDebugOverPusher: true,
    publicFields: [{ key: "baseUrl", label: "URL base", kind: "url", required: true, urlOriginOnly: true }],
    secretFields: [{ key: "token", label: "Token", required: true }],
})
