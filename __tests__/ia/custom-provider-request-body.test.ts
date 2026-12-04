import { createHash } from "node:crypto"
import { inspect } from "node:util"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { APICallError, generateText, streamText } from "ai"
import { defineIntegration } from "../../src/core/definition"
import { createTestRuntime, type TestRuntime } from "../../src/testing"

/**
 * Corpo das gerações do provedor customizado (OPE-251): parâmetros extras e identificador do usuário final (SHA-256 do id
 * cru que o app informa; sem ele, o id de reserva gravado no cadastro). Desligado e sem extras, o corpo é o de antes.
 */

const store = vi.hoisted(() => ({ docs: [] as Record<string, unknown>[], updates: 0 }))

vi.mock("../../src/integrations/ia/custom/model", () => ({
    AiCustomProvider: {
        find: () => ({ sort: () => ({ lean: async () => store.docs.map((doc) => ({ ...doc })) }) }),
        findOne: ({ slug }: { slug: string }) => ({ lean: async () => store.docs.find((doc) => doc.slug === slug) ?? null }),
        updateOne: async (filter: { slug: string; fallbackEndUserId: { $exists: false } }, update: { $set: { fallbackEndUserId: string } }) => {
            store.updates += 1
            await Promise.resolve()
            const doc = store.docs.find((item) => item.slug === filter.slug && item.fallbackEndUserId === undefined)
            if (doc) doc.fallbackEndUserId = update.$set.fallbackEndUserId
        },
    },
}))

import { configureIaServer } from "../../src/integrations/ia/server-config"
import { describeAiError, prepareModel } from "../../src/integrations/ia/ai/stream"
import { invalidateCustomProviders, testCustomProvider } from "../../src/integrations/ia/custom/server"
import { customProviderDefinition } from "../../src/integrations/ia/custom/pure"

const hub = defineIntegration({ id: "ai_providers", name: "Provedores de IA", description: "Hub", path: "provedores-ia", streamsDebugOverPusher: true, publicFields: [], secretFields: [] })
const now = new Date("2026-12-03T12:00:00Z")
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

let rt: TestRuntime

function setup(slug: string, extra: Record<string, unknown> = {}) {
    store.docs = [{ slug, name: "Kado", baseUrl: "https://api.kado.so/v1", manualModels: [{ id: "kado" }], createdAt: now, updatedAt: now, ...extra }]
    store.updates = 0
    rt = createTestRuntime({ integrations: [hub, customProviderDefinition({ slug, name: "Kado", baseUrl: "https://api.kado.so/v1" })] })
    invalidateCustomProviders()
}

const completion = () =>
    Response.json({ id: "c1", object: "chat.completion", created: 1, model: "kado", choices: [{ index: 0, message: { role: "assistant", content: "oi" }, finish_reason: "stop" }], usage: { prompt_tokens: 3, completion_tokens: 1, total_tokens: 4 } })

function mockCompletions() {
    return vi.spyOn(globalThis, "fetch").mockImplementation(async () => completion())
}

function bodyOf(fetchMock: ReturnType<typeof mockCompletions>, call = 0): Record<string, unknown> {
    const [url, init] = fetchMock.mock.calls[call]!
    expect(String(url)).toBe("https://api.kado.so/v1/chat/completions")
    return JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>
}

async function generate(slug: string, request: { endUser?: string | null; session?: string } = {}) {
    const prepared = await prepareModel({ provider: `custom-${slug}`, model: "kado", session: request.session ?? null, endUser: request.endUser })
    await generateText({ model: prepared.model, prompt: "olá" })
}

beforeEach(() => {
    vi.restoreAllMocks()
    configureIaServer({})
})

afterEach(() => {
    configureIaServer({})
})

describe("identificador do usuário final", () => {
    it("ligado com o gancho do app: envia o SHA-256 do id (64 hex), nunca o id cru, o mesmo em sessões diferentes", async () => {
        setup("kado-hook", { endUserId: { enabled: true, field: "safety_identifier" } })
        const hook = vi.fn(async () => "instancia-dona")
        configureIaServer({ endUserId: hook })
        const fetchMock = mockCompletions()
        await generate("kado-hook", { session: "sessao-1" })
        await generate("kado-hook", { session: "sessao-2" })
        const first = bodyOf(fetchMock, 0)
        const second = bodyOf(fetchMock, 1)
        expect(first.safety_identifier).toBe(sha256("instancia-dona"))
        expect(first.safety_identifier).toMatch(/^[0-9a-f]{64}$/)
        expect(second.safety_identifier).toBe(first.safety_identifier)
        expect(JSON.stringify(first)).not.toContain("instancia-dona")
        expect(hook).toHaveBeenCalledWith({ providerId: "custom-kado-hook", origin: null })
    })

    it("outra instância (outro id no gancho) envia outro valor", async () => {
        setup("kado-outra", { endUserId: { enabled: true, field: "safety_identifier" } })
        const fetchMock = mockCompletions()
        configureIaServer({ endUserId: () => "instancia-dona" })
        await generate("kado-outra")
        configureIaServer({ endUserId: () => "instancia-alfredo" })
        await generate("kado-outra")
        expect(bodyOf(fetchMock, 0).safety_identifier).not.toBe(bodyOf(fetchMock, 1).safety_identifier)
        expect(bodyOf(fetchMock, 1).safety_identifier).toBe(sha256("instancia-alfredo"))
    })

    it("o endUser da chamada vence o gancho; o campo pode ter outro nome", async () => {
        setup("kado-request", { endUserId: { enabled: true, field: "user_hash" } })
        configureIaServer({ endUserId: () => "instancia-dona" })
        const fetchMock = mockCompletions()
        await generate("kado-request", { endUser: " empresa-42 " })
        const body = bodyOf(fetchMock)
        expect(body.user_hash).toBe(sha256("empresa-42"))
        expect(body).not.toHaveProperty("safety_identifier")
    })

    it("sem gancho (ou gancho com null): usa o id de reserva do provedor, gravado uma vez e estável", async () => {
        setup("kado-reserva", { endUserId: { enabled: true, field: "safety_identifier" } })
        configureIaServer({ endUserId: () => null })
        const fetchMock = mockCompletions()
        await Promise.all([generate("kado-reserva"), generate("kado-reserva")])
        await generate("kado-reserva")
        const fallback = store.docs[0]!.fallbackEndUserId as string
        expect(fallback).toMatch(/^[0-9a-f-]{36}$/)
        expect(store.updates).toBe(1)
        const values = [0, 1, 2].map((call) => bodyOf(fetchMock, call).safety_identifier)
        expect(new Set(values)).toEqual(new Set([sha256(fallback)]))
    })

    it("gancho que falha: a geração falha com a mensagem pt-BR, sem valor no log", async () => {
        setup("kado-falha", { endUserId: { enabled: true, field: "safety_identifier" } })
        configureIaServer({
            endUserId: () => {
                throw new Error("segredo-do-app")
            },
        })
        const fetchMock = mockCompletions()
        await expect(prepareModel({ provider: "custom-kado-falha", model: "kado" })).rejects.toThrow("Não foi possível obter o identificador do usuário final de Kado.")
        expect(fetchMock).not.toHaveBeenCalled()
        expect(JSON.stringify(rt.logger.lines)).not.toContain("segredo-do-app")
    })
})

describe("parâmetros extras", () => {
    it("desligado e sem extras: o corpo é o de antes (sem campo novo)", async () => {
        setup("kado-desligado")
        const fetchMock = mockCompletions()
        await generate("kado-desligado")
        const body = bodyOf(fetchMock)
        expect(Object.keys(body).sort()).toEqual(["messages", "model"])
        expect(body.model).toBe("kado")
    })

    it("mescla os extras no corpo (também no streaming); o SDK vence nos campos que monta e um undefined dele não apaga o extra", async () => {
        setup("kado-extras", { extraBodyJson: JSON.stringify({ metadata: { app: "opex", region: "BR" }, temperature: 0.2 }), endUserId: { enabled: true, field: "safety_identifier" } })
        configureIaServer({ endUserId: () => "instancia-dona" })
        const fetchMock = mockCompletions()
        await generate("kado-extras")
        const body = bodyOf(fetchMock)
        expect(body.metadata).toEqual({ app: "opex", region: "BR" })
        expect(body.temperature).toBe(0.2)
        expect(body.model).toBe("kado")
        expect(body.messages).toEqual([{ role: "user", content: "olá" }])
        expect(body.safety_identifier).toBe(sha256("instancia-dona"))

        fetchMock.mockImplementation(async () => new Response('data: {"id":"c2","object":"chat.completion.chunk","created":1,"model":"kado","choices":[{"index":0,"delta":{"content":"oi"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n', { headers: { "Content-Type": "text/event-stream" } }))
        const prepared = await prepareModel({ provider: "custom-kado-extras", model: "kado" })
        const result = streamText({ model: prepared.model, prompt: "olá", temperature: 0.7 })
        await result.consumeStream()
        const streamed = bodyOf(fetchMock, 1)
        expect(streamed.stream).toBe(true)
        expect(streamed.temperature).toBe(0.7)
        expect(streamed.metadata).toEqual({ app: "opex", region: "BR" })
        expect(streamed.safety_identifier).toBe(sha256("instancia-dona"))
    })

    it("erro do provedor: a mensagem e o log não trazem o hash nem os extras", async () => {
        setup("kado-erro", { extraBodyJson: JSON.stringify({ metadata: { marcador: "extra-secreto" } }), endUserId: { enabled: true, field: "safety_identifier" } })
        configureIaServer({ endUserId: () => "instancia-dona" })
        vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ error: { message: "Commercial API keys require a stable safety_identifier" } }, { status: 400 }))
        const prepared = await prepareModel({ provider: "custom-kado-erro", model: "kado" })
        const error = await generateText({ model: prepared.model, prompt: "olá", maxRetries: 0 }).catch((caught: unknown) => caught)
        const message = describeAiError(error, "custom-kado-erro", "kado")
        expect(message).toBe("Kado recusou a geração (HTTP 400).")
        expect(message).not.toContain(sha256("instancia-dona"))
        expect(message).not.toContain("extra-secreto")
        const logged = JSON.stringify(rt.logger.lines)
        expect(logged).not.toContain(sha256("instancia-dona"))
        expect(logged).not.toContain("extra-secreto")
    })

    it("recusa que ecoa o hash (mensagem, resposta e cabeçalho) e um extra numérico: o erro entregue e o log do streamText não carregam nada disso", async () => {
        setup("kado-eco", { extraBodyJson: JSON.stringify({ metadata: { user_ip: "203.0.113.9", tenant_id: 987654 } }), endUserId: { enabled: true, field: "safety_identifier" } })
        configureIaServer({ endUserId: () => "instancia-dona" })
        const hash = sha256("instancia-dona")
        vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
            Response.json(
                { error: { message: `safety_identifier ${hash} recusado para user_ip 203.0.113.9 e tenant 987654`, param: hash } },
                { status: 400, headers: { "x-debug-safety-identifier": hash, "x-tenant": "987654", "retry-after-ms": "987654", "retry-after": "987654" } },
            ),
        )
        const leaks = (value: unknown) => {
            const text = inspect(value, { depth: 10 })
            return [hash, "203.0.113.9", "987654", "instancia-dona"].some((secret) => text.includes(secret))
        }

        const prepared = await prepareModel({ provider: "custom-kado-eco", model: "kado" })
        const error = await generateText({ model: prepared.model, prompt: "olá", maxRetries: 0 }).catch((caught: unknown) => caught)
        expect(APICallError.isInstance(error)).toBe(true)
        const apiError = error as InstanceType<typeof APICallError>
        expect(apiError.statusCode).toBe(400)
        expect(apiError.isRetryable).toBe(false)
        expect(apiError.message).toBe("Kado recusou a geração (HTTP 400).")
        expect(apiError.requestBodyValues).toEqual({})
        expect(apiError.responseBody).toBeUndefined()
        expect(apiError.responseHeaders).toBeUndefined()
        expect(leaks(error)).toBe(false)
        expect(leaks(describeAiError(error, "custom-kado-eco", "kado"))).toBe(false)

        // O streamText sem onError registra o erro inteiro com console.error.
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined)
        const streamed = await prepareModel({ provider: "custom-kado-eco", model: "kado" })
        const parts: unknown[] = []
        for await (const part of streamText({ model: streamed.model, prompt: "olá", maxRetries: 0 }).fullStream) parts.push(part)
        const errorPart = parts.find((part) => (part as { type?: string }).type === "error")
        expect(errorPart).toBeTruthy()
        expect(leaks(errorPart)).toBe(false)
        expect(consoleError).toHaveBeenCalled()
        expect(leaks(consoleError.mock.calls)).toBe(false)
        expect(leaks(rt.logger.lines)).toBe(false)
    })

    it("o Testar conexão continua só com GET /models", async () => {
        setup("kado-teste", { extraBodyJson: JSON.stringify({ metadata: { app: "opex" } }), endUserId: { enabled: true, field: "safety_identifier" } })
        const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: [{ id: "kado" }] }))
        await testCustomProvider({ id: "ai_custom_kado-teste", emit: vi.fn(), signal: new AbortController().signal })
        expect(fetchMock).toHaveBeenCalledTimes(1)
        const [url, init] = fetchMock.mock.calls[0]!
        expect(String(url)).toBe("https://api.kado.so/v1/models")
        expect((init as RequestInit).body).toBeUndefined()
    })
})
