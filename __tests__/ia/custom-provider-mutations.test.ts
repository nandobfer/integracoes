import { beforeEach, describe, expect, it, vi } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { createTestRuntime, type TestRuntime } from "../../src/testing"

/**
 * Criação e exclusão de provedor customizado: a exclusão apaga a configuração (chaves cifradas) antes do cadastro, para
 * não deixar segredo órfão se a remoção falhar; criações simultâneas com o mesmo nome ganham slugs diferentes (o índice
 * único recusa a segunda, que tenta o próximo sufixo).
 */

const store = vi.hoisted(() => ({ docs: [] as Record<string, unknown>[] }))

vi.mock("../../src/integrations/ia/custom/model", () => {
    const duplicate = () => Object.assign(new Error("E11000 duplicate key error"), { code: 11000 })
    return {
        AiCustomProvider: {
            find: () => ({ lean: async () => store.docs.map((doc) => ({ slug: doc.slug })), sort: () => ({ lean: async () => [...store.docs] }) }),
            findOne: ({ slug }: { slug: string }) => ({ lean: async () => store.docs.find((doc) => doc.slug === slug) ?? null }),
            deleteOne: async ({ slug }: { slug: string }) => {
                store.docs = store.docs.filter((doc) => doc.slug !== slug)
            },
            create: async (data: Record<string, unknown>) => {
                // Simula as duas criações lendo os slugs antes de qualquer gravação: a leitura já aconteceu; aqui só o índice decide.
                await Promise.resolve()
                if (store.docs.some((doc) => doc.slug === data.slug)) throw duplicate()
                const doc = { ...data, createdAt: new Date(), updatedAt: new Date() }
                store.docs.push(doc)
                return { slug: data.slug, toObject: () => doc }
            },
        },
    }
})

import { createCustomProvider, deleteCustomProvider, invalidateCustomProviders } from "../../src/integrations/ia/custom/server"
import { AiCustomProvider } from "../../src/integrations/ia/custom/model"

const hub = defineIntegration({ id: "ai_providers", name: "Provedores de IA", description: "Hub", path: "provedores-ia", streamsDebugOverPusher: true, publicFields: [], secretFields: [] })
let rt: TestRuntime
const configs = () => rt.deps.persistence!.configs

beforeEach(() => {
    vi.restoreAllMocks()
    store.docs = []
    rt = createTestRuntime({ integrations: [hub] })
    invalidateCustomProviders()
})

describe("exclusão do provedor customizado", () => {
    it("se a remoção da configuração falhar, o cadastro continua (sem chave órfã) e a exclusão pode ser repetida", async () => {
        await createCustomProvider({ name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [] }, "dono")
        expect(await configs().exists("ai_custom_groq")).toBe(true)
        const remove = vi.spyOn(configs(), "remove").mockRejectedValueOnce(new Error("mongo fora do ar"))
        await expect(deleteCustomProvider("groq", "dono")).rejects.toThrow("mongo fora do ar")
        expect(store.docs.map((doc) => doc.slug)).toEqual(["groq"])
        expect(await configs().exists("ai_custom_groq")).toBe(true)
        remove.mockRestore()
        await deleteCustomProvider("groq", "dono")
        expect(store.docs).toEqual([])
        expect(await configs().exists("ai_custom_groq")).toBe(false)
    })

    it("se apagar o cadastro falhar, nada muda: cadastro e chaves continuam", async () => {
        await createCustomProvider({ name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [] }, "dono")
        const remove = vi.spyOn(configs(), "remove")
        vi.spyOn(AiCustomProvider, "deleteOne").mockRejectedValueOnce(new Error("mongo fora do ar"))
        await expect(deleteCustomProvider("groq", "dono")).rejects.toThrow("mongo fora do ar")
        expect(remove).not.toHaveBeenCalled()
        expect(store.docs.map((doc) => doc.slug)).toEqual(["groq"])
        expect(await configs().exists("ai_custom_groq")).toBe(true)
    })

    it("se até a restauração falhar, as chaves ficam guardadas e um provedor novo com o mesmo nome (outra URL) não as adota", async () => {
        await createCustomProvider({ name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [] }, "dono")
        await configs().set("ai_custom_groq", { secretValues: { apiKey: "chave-antiga" } } as never, "dono")
        vi.spyOn(configs(), "remove").mockRejectedValueOnce(new Error("mongo fora do ar"))
        vi.spyOn(AiCustomProvider, "create").mockRejectedValueOnce(new Error("mongo fora do ar"))
        await expect(deleteCustomProvider("groq", "dono")).rejects.toThrow("mongo fora do ar")
        expect(store.docs).toEqual([])
        expect(await configs().exists("ai_custom_groq")).toBe(true)
        const created = await createCustomProvider({ name: "Groq", baseUrl: "https://outro-servico.example/v1", manualModels: [] }, "dono")
        expect(created.slug).toBe("groq-2")
        expect(created.integrationId).toBe("ai_custom_groq-2")
        expect(rt.persistence.state.configs.get("ai_custom_groq-2")?.secretValues).toEqual({})
        // As chaves antigas continuam só na configuração original, sem cadastro que as use.
        expect(rt.persistence.state.configs.get("ai_custom_groq")?.secretValues).toEqual({ apiKey: "chave-antiga" })
        expect(store.docs.map((doc) => doc.slug)).toEqual(["groq-2"])
    })
})

describe("criação simultânea", () => {
    it("duas criações com o mesmo nome ganham slugs diferentes, cada uma com a própria configuração", async () => {
        const input = { name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [] }
        const created = await Promise.all([createCustomProvider(input, "dono"), createCustomProvider(input, "dono")])
        expect(created.map((dto) => dto.slug).sort()).toEqual(["groq", "groq-2"])
        expect(await configs().exists("ai_custom_groq")).toBe(true)
        expect(await configs().exists("ai_custom_groq-2")).toBe(true)
    })
})
