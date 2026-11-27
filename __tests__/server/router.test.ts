import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { defineIntegrationServer } from "../../src/server/adapter"
import { handleIntegrationsRequest } from "../../src/server/router"
import { DomainError, okResponse, route } from "../../src/server/services"
import { createTestRuntime } from "../../src/testing"

const github = defineIntegration({ id: "github", name: "GitHub", description: "Repos", defaultEnvironment: "externo", streamsDebugOverPusher: true, publicFields: [], secretFields: [] })

const adapter = defineIntegrationServer({
    id: "github",
    routes: [
        route("GET", "github/links/:linkId", async ({ params, actor }) => okResponse({ linkId: params.linkId, actor: actor.id })),
        route("POST", "github/links", async () => {
            throw new DomainError(409, "Vínculo já existe", "LINK_TAKEN")
        }),
        route("GET", "providers/:provider/models", async ({ params }) => okResponse({ provider: params.provider }), { mount: "ai" }),
    ],
})

describe("handleIntegrationsRequest", () => {
    it("despacha a rota do adaptador com os parâmetros e o ator do app", async () => {
        createTestRuntime({ integrations: [github], adapters: [adapter] })
        const res = await handleIntegrationsRequest(new Request("http://app/api/integrations/github/links/l1"), { segments: ["github", "links", "l1"] })
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ success: true, data: { linkId: "l1", actor: "test-owner" } })
    })

    it("respeita o ponto de montagem (`/api/ai/...`)", async () => {
        createTestRuntime({ integrations: [github], adapters: [adapter] })
        const ai = await handleIntegrationsRequest(new Request("http://app/api/ai/providers/gemini/models"), { mount: "ai", segments: ["providers", "gemini", "models"] })
        expect(await ai.json()).toEqual({ success: true, data: { provider: "gemini" } })
        const wrongMount = await handleIntegrationsRequest(new Request("http://app/api/integrations/providers/gemini/models"), { segments: ["providers", "gemini", "models"] })
        expect(wrongMount.status).toBe(404)
    })

    it("DomainError vira a resposta padronizada com status e código", async () => {
        createTestRuntime({ integrations: [github], adapters: [adapter] })
        const res = await handleIntegrationsRequest(new Request("http://app/api/integrations/github/links", { method: "POST" }), { segments: ["github", "links"] })
        expect(res.status).toBe(409)
        expect(await res.json()).toEqual({ success: false, error: "Vínculo já existe", code: "LINK_TAKEN" })
    })

    it("recusa quando o app não autoriza e responde 404 sem rota", async () => {
        createTestRuntime({ integrations: [github], adapters: [adapter], overrides: { authorize: async () => new Response("{}", { status: 401 }) } })
        const denied = await handleIntegrationsRequest(new Request("http://app/api/integrations/github/links/l1"), { segments: ["github", "links", "l1"] })
        expect(denied.status).toBe(401)
        createTestRuntime({ integrations: [github], adapters: [adapter] })
        const missing = await handleIntegrationsRequest(new Request("http://app/api/integrations/nada/aqui/mesmo"), { segments: ["nada", "aqui", "mesmo"] })
        expect(missing.status).toBe(404)
    })
})
