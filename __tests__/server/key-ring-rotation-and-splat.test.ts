import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { defineIntegrationServer } from "../../src/server/adapter"
import { getIntegration } from "../../src/server/config"
import { handleIntegrationsRequest } from "../../src/server/router"
import { createTestRuntime } from "../../src/testing"

/** Chaveiro em rodízio (`keyRingRotation`, sem chave principal) e rota de adaptador com `*` (proxy). */

const provider = defineIntegration({
    id: "ai_x",
    name: "Provedor X",
    description: "IA",
    streamsDebugOverPusher: false,
    permissions: { view: "x.view", edit: "x.edit" },
    publicFields: [],
    secretFields: [{ key: "apiKey", label: "API key", env: ["X_API_KEY"], keyRing: true, keyRingRotation: true }],
})

const at = (iso: string) => new Date(iso)

describe("chaveiro em rodízio (keyRingRotation)", () => {
    it("vale a primeira chave em uso pela ordem de cadastro; vazio cai no ambiente; cadastradas sem uso ficam sem chave", async () => {
        const runtime = createTestRuntime({ integrations: [provider], env: { X_API_KEY: "sk-env" } })
        const box = runtime.deps.secretBox
        const key = (id: string, secret: string, when: string) => ({ id, name: id, secret: box.encrypt(secret), createdAt: at(when), updatedAt: at(when) })

        expect((await getIntegration("ai_x")).values).toEqual({ apiKey: "sk-env" })

        runtime.setConfigs({ ai_x: { integrationId: "ai_x", publicValues: {}, secretValues: {}, apiKeys: [key("b", "sk-b", "2026-02-01"), key("a", "sk-a", "2026-01-01")], selectedApiKeyIds: ["b", "a"] } })
        const both = await getIntegration("ai_x")
        expect(both.values).toEqual({ apiKey: "sk-a" })
        expect(both.secretSources.apiKey).toBe("db")

        runtime.setConfigs({ ai_x: { integrationId: "ai_x", publicValues: {}, secretValues: {}, apiKeys: [key("b", "sk-b", "2026-02-01"), key("a", "sk-a", "2026-01-01")], selectedApiKeyIds: ["b"] } })
        const single = await getIntegration("ai_x")
        expect(single.values).toEqual({ apiKey: "sk-b" })
        expect(single.version).not.toBe(both.version)

        runtime.setConfigs({ ai_x: { integrationId: "ai_x", publicValues: {}, secretValues: {}, apiKeys: [key("a", "sk-a", "2026-01-01")], selectedApiKeyIds: [] } })
        const none = await getIntegration("ai_x")
        expect(none.values.apiKey).toBeUndefined()
        expect(none.secretSources.apiKey).toBe("none")
    })
})

describe("rota de adaptador com `*`", () => {
    it("casa um ou mais segmentos, com o resto sem decodificar em params['*']; sem segmento a mais, não casa", async () => {
        const seen: string[] = []
        createTestRuntime({
            integrations: [provider],
            adapters: [defineIntegrationServer({ id: "ai_x", routes: [{ method: "GET", path: "ai_x/proxy/*", handler: ({ params }) => (seen.push(params["*"]!), Response.json({ success: true })) }] })],
        })
        const get = (segments: string[]) => handleIntegrationsRequest(new Request(`http://app/api/integrations/${segments.join("/")}`), { segments })
        expect((await get(["ai_x", "proxy", "channels", "a%2Fb"])).status).toBe(200)
        expect(seen).toEqual(["channels/a%2Fb"])
        expect((await get(["ai_x", "proxy"])).status).toBe(404)
    })
})

describe("validade do cache das configurações (configCacheTtlMs)", () => {
    it("com 0, cada leitura vê a configuração gravada na hora", async () => {
        const runtime = createTestRuntime({ integrations: [provider], overrides: { configCacheTtlMs: 0 } })
        const box = runtime.deps.secretBox
        expect((await getIntegration("ai_x")).values.apiKey).toBeUndefined()
        // Gravado direto na persistência, sem invalidar o cache: com TTL 0, a leitura seguinte já vê.
        runtime.persistence.state.configs.set("ai_x", { integrationId: "ai_x", publicValues: {}, secretValues: {}, apiKeys: [{ id: "a", name: "a", secret: box.encrypt("sk-a"), createdAt: at("2026-01-01"), updatedAt: at("2026-01-01") }], selectedApiKeyIds: ["a"] } as never)
        expect((await getIntegration("ai_x")).values).toEqual({ apiKey: "sk-a" })
    })
})
