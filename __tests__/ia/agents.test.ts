import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"

/**
 * OPE-230: core de agentes da biblioteca — registro de agentes do app, configuração salva em `ai_feature_settings`
 * (mesmo documento de antes: sem recadastro), disponibilidade, corrente de reservas e o teste do hub "Agentes".
 */

const mocks = vi.hoisted(() => ({ connection: vi.fn() }))
vi.mock("../../src/integrations/ia/ai/connection", () => ({ confirmAiProviderConnection: mocks.connection }))

import { configureIaServer } from "../../src/integrations/ia/server-config"
import { createTestRuntime, type TestRuntime } from "../../src/testing"
import { createAiAgentRegistry, defineAiAgent, modelChainOf, providersForAgent, runModelChain } from "../../src/integrations/ia/agents"
import { agentAvailability, aiAgentsTester, loadAgentSettings, normalizeProviderFields, persistAgentSettings } from "../../src/integrations/ia/agents/server"

function memorySettings(rows: Record<string, { settings: Record<string, unknown>; updatedAt: Date; updatedBy: string }>) {
    return {
        rows,
        findOne: ({ feature }: { feature: string }) => ({ lean: async () => (rows[feature] ? { feature, ...rows[feature] } : null) }),
        updateOne: async ({ feature }: { feature: string }, update: { $set: { settings: Record<string, unknown>; updatedAt: Date; updatedBy: string } }) => {
            rows[feature] = update.$set
            return { acknowledged: true }
        },
    }
}

const schema = z.object({ enabled: z.boolean(), provider: z.string().nullable(), model: z.string().nullable(), instructions: z.string() })
const defaults = { enabled: false, provider: null, model: null, instructions: "padrão" }

let runtime: TestRuntime
beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined)
    runtime = createTestRuntime({ integrations: [] })
    mocks.connection.mockReset()
})
afterEach(() => configureIaServer({}))

describe("registro de agentes", () => {
    it("o app declara os agentes; ids repetidos são recusados; acha o dono de uma configuração salva", () => {
        const registry = createAiAgentRegistry([
            defineAiAgent({ id: "catalogador", label: "Catalogador", role: "Resume e marca tarefas", settingsKeys: ["task-summary", "task-tags"] }),
            defineAiAgent({ id: "refinador", label: "Refinador", role: "Refina tarefas", requirements: { opencodeOnly: true } }),
        ])
        expect(registry.get("refinador")?.label).toBe("Refinador")
        expect(registry.bySettingsKey("task-tags")?.id).toBe("catalogador")
        expect(() => createAiAgentRegistry([defineAiAgent({ id: "a", label: "A", role: "" }), defineAiAgent({ id: "a", label: "B", role: "" })])).toThrow("Agente duplicado")
    })

    it("provedores de cada agente: só OpenCode, com JEV ou sem o OpenCode de sessão (ferramentas do app)", () => {
        const all = ["opencode", "gemini", "jev", "vercel-gateway"] as const
        expect(providersForAgent(all, { opencodeOnly: true })).toEqual(["opencode"])
        expect(providersForAgent(all)).toEqual(["opencode", "gemini", "vercel-gateway"])
        expect(providersForAgent(all, { allowJev: true, needsTools: true })).toEqual(["gemini", "jev", "vercel-gateway"])
    })
})

describe("corrente de modelos", () => {
    const failed = (reason: string) => ({ ok: false, reason })
    const ok = { ok: true, reason: null }

    it("principal + reservas sem repetidos", () => {
        expect(modelChainOf({ model: "a", variant: null }, [{ model: "a", variant: null }, { model: "b" }, { model: "a", variant: "high" }])).toEqual([{ model: "a", variant: null }, { model: "b" }, { model: "a", variant: "high" }])
    })

    it("troca para a reserva só em falha do modelo, avisa a troca e devolve todas as tentativas", async () => {
        const onSwitch = vi.fn()
        const attempt = vi.fn(async (choice: { model: string }) => (choice.model === "a" ? failed("HTTP 429") : ok))
        const run = await runModelChain([{ model: "a" }, { model: "b" }, { model: "c" }], attempt, { shouldFallback: (result) => !result.ok, reason: (result) => result.reason, onSwitch })
        expect(run).toMatchObject({ result: ok, index: 1, choice: { model: "b" }, exhausted: false })
        expect(run.results).toHaveLength(2)
        expect(onSwitch).toHaveBeenCalledWith({ from: { model: "a" }, to: { model: "b" }, index: 1, total: 2, reason: "HTTP 429" })
    })

    it("esgota a corrente; cancelamento e reconexão (só o principal) não trocam", async () => {
        const always = async () => failed("x")
        expect(await runModelChain([{ model: "a" }, { model: "b" }], always, { shouldFallback: () => true })).toMatchObject({ index: 1, exhausted: true })
        const controller = new AbortController()
        controller.abort()
        expect(await runModelChain([{ model: "a" }, { model: "b" }], always, { shouldFallback: () => true, signal: controller.signal })).toMatchObject({ index: 0, exhausted: false })
        const attach = vi.fn(always)
        expect(await runModelChain([{ model: "a" }, { model: "b" }], attach, { shouldFallback: () => true, attachOnly: true })).toMatchObject({ index: 0, exhausted: true })
        expect(attach).toHaveBeenCalledTimes(1)
        await expect(runModelChain([], always, { shouldFallback: () => true })).rejects.toThrow("Corrente de modelos vazia")
    })
})

describe("configuração salva dos agentes", () => {
    it("lê o documento existente de ai_feature_settings sem alterá-lo (sem recadastro); inválido cai nos valores iniciais", async () => {
        const store = memorySettings({ "task-summary": { settings: { enabled: true, provider: "gemini", model: "gemini-3-pro" }, updatedAt: new Date("2026-11-01"), updatedBy: "dono" } })
        configureIaServer({ models: { AiFeatureSetting: store as never } })
        const loaded = await loadAgentSettings("task-summary", schema, defaults)
        expect(loaded).toEqual({ settings: { enabled: true, provider: "gemini", model: "gemini-3-pro", instructions: "padrão" }, isDefault: false, updatedAt: new Date("2026-11-01") })
        expect(await loadAgentSettings("nada", schema, defaults)).toEqual({ settings: defaults, isDefault: true, updatedAt: null })
        store.rows.ruim = { settings: { enabled: "sim" }, updatedAt: new Date(), updatedBy: "dono" }
        expect((await loadAgentSettings("ruim", schema, defaults)).isDefault).toBe(true)
    })

    it("grava no mesmo documento, audita FeatureIA e publica ai-feature-updated", async () => {
        const store = memorySettings({})
        configureIaServer({ models: { AiFeatureSetting: store as never } })
        const next = { ...defaults, enabled: true }
        await persistAgentSettings("task-tags", next, "dono", { isDefault: true, settings: defaults })
        expect(store.rows["task-tags"]).toMatchObject({ settings: next, updatedBy: "dono" })
        expect(runtime.audits[0]).toMatchObject({ entidade: "FeatureIA", entidadeId: "task-tags", depois: next })
        expect(runtime.realtime.events).toContainEqual({ channels: ["private-app"], event: "ai-feature-updated", payload: { feature: "task-tags" } })
    })

    it("campos que não se aplicam ao provedor viram vazios", () => {
        const base = { enabled: true, model: "m", agent: "build", variant: "", temperature: 0.4, maxOutputTokens: 100 }
        expect(normalizeProviderFields({ ...base, provider: "opencode" })).toMatchObject({ agent: "build", variant: null, temperature: null, maxOutputTokens: null })
        expect(normalizeProviderFields({ ...base, provider: "vercel-gateway" })).toMatchObject({ agent: null, temperature: 0.4, maxOutputTokens: 100 })
    })
})

describe("disponibilidade e teste do hub Agentes", () => {
    it("explica o motivo apontando Agentes e Provedores de IA", async () => {
        expect(await agentAvailability({ enabled: false, provider: null, model: null }, '"Resumos"')).toEqual({ available: false, reason: '"Resumos" está desativada em Integrações › Agentes' })
        expect((await agentAvailability({ enabled: true, provider: null, model: null }, "X")).reason).toBe("Selecione o provedor e o modelo em Integrações › Agentes")
        mocks.connection.mockResolvedValueOnce({ configured: true, connected: false, detail: "ECONNREFUSED" })
        expect((await agentAvailability({ enabled: true, provider: "gemini", model: "m" }, "X")).reason).toBe("Gemini não está conectado (ECONNREFUSED): o provedor não respondeu agora; o resultado fica em Integrações › Provedores de IA › Gemini")
        mocks.connection.mockResolvedValueOnce({ configured: true, connected: true, detail: null })
        expect(await agentAvailability({ enabled: true, provider: "gemini", model: "m" }, "X")).toEqual({ available: true, reason: null })
    })

    it("verde com todos os ligados disponíveis, amarelo com parte, erro com nenhum", async () => {
        const emit = vi.fn()
        const signal = new AbortController().signal
        const check = (enabled: boolean, available: boolean) => ({ label: "A", enabled, availability: { available, reason: available ? null : "fora" } })
        expect(await aiAgentsTester(async () => [check(true, true), check(false, false)])({ emit, signal } as never)).toBe("1 agente(s) disponível(is)")
        expect(await aiAgentsTester(async () => [check(true, true), check(true, false)])({ emit, signal } as never)).toMatchObject({ message: "1 de 2 agente(s) disponível(is)" })
        await expect(aiAgentsTester(async () => [check(true, false)])({ emit, signal } as never)).rejects.toThrow("Nenhum agente ligado está disponível")
    })
})
