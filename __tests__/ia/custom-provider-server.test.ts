import { beforeEach, describe, expect, it, vi } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { createTestRuntime } from "../../src/testing"

const docs = vi.hoisted(() => ({ list: [] as Record<string, unknown>[] }))

vi.mock("../../src/integrations/ia/custom/model", () => ({
    AiCustomProvider: { find: () => ({ sort: () => ({ lean: async () => docs.list }) }) },
}))

import { invalidateCustomProviders, listCustomModels, testCustomProvider } from "../../src/integrations/ia/custom/server"
import { customProviderDefinition } from "../../src/integrations/ia/custom/pure"

const hub = defineIntegration({ id: "ai", name: "IA", description: "Hub", defaultEnvironment: "externo", path: "ia", streamsDebugOverPusher: true, publicFields: [], secretFields: [] })
const now = new Date("2026-11-27T12:00:00Z")

function setup(manualModels: Record<string, unknown>[]) {
    docs.list = [{ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels, createdAt: now, updatedAt: now }]
    createTestRuntime({ integrations: [hub, customProviderDefinition({ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1" })] })
    invalidateCustomProviders()
}

describe("provedor customizado (servidor)", () => {
    beforeEach(() => {
        vi.restoreAllMocks()
    })

    it("junta os modelos de GET /models com os manuais, sem chave (sem Authorization)", async () => {
        setup([{ id: "llama-manual", label: "Llama manual", inputUsdPerM: 1, outputUsdPerM: 2 }])
        const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: [{ id: "llama-3.1-8b" }, { id: "llama-manual" }] }))
        const models = await listCustomModels("custom-groq")
        expect(models.map((model) => model.id).sort()).toEqual(["llama-3.1-8b", "llama-manual"])
        expect(models.find((model) => model.id === "llama-manual")?.name).toBe("Llama manual")
        const [url, init] = fetchMock.mock.calls[0]!
        expect(String(url)).toBe("https://api.groq.com/openai/v1/models")
        expect(new Headers((init as RequestInit).headers).has("Authorization")).toBe(false)
    })

    it("servidor sem /models (404): o teste passa em amarelo com os modelos manuais", async () => {
        setup([{ id: "m1" }])
        vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("not found", { status: 404 }))
        const emit = vi.fn()
        const result = await testCustomProvider({ id: "ai_custom_groq", emit, signal: new AbortController().signal })
        expect(result).toEqual({ status: "warn", message: expect.stringContaining("1 modelo(s) manual(is)") })
    })

    it("sem /models e sem modelo manual, o teste falha com a orientação", async () => {
        setup([])
        vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("not found", { status: 404 }))
        await expect(testCustomProvider({ id: "ai_custom_groq", emit: vi.fn(), signal: new AbortController().signal })).rejects.toThrow(/cadastre os ids dos modelos/)
    })
})
