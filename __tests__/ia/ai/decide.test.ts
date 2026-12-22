import "../../helpers/opex-runtime"
import { beforeEach, describe, expect, it, vi } from "vitest"

/** OPE-268: chamada única de decisão — mapeamento ida/volta no formato do JEV, roteamento, limites, recusa e consumo. */

const mocks = vi.hoisted(() => ({
    decide: vi.fn(),
    jev: vi.fn(),
    consumption: vi.fn(),
    gemini: vi.fn(),
    openai: vi.fn(),
    gateway: vi.fn(),
    listModels: vi.fn(),
}))

vi.mock("ai", async (importOriginal) => ({ ...(await importOriginal<typeof import("ai")>()), experimental_decide: mocks.decide }))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/jev", () => ({ askJevSystemOne: mocks.jev }))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/consumption", () => ({ recordAiConsumption: mocks.consumption }))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/gemini", () => ({
    createGeminiProvider: async () => ({ provider: { decisionModel: (id: string) => mocks.gemini(id) }, currentKeyId: () => "key_gemini" }),
}))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/openai", () => ({
    createOpenaiProvider: async () => ({ provider: { decisionModel: (id: string) => mocks.openai(id) }, currentKeyId: () => "key_openai" }),
}))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/vercel-gateway", () => ({
    createVercelGatewayDecisionModel: async (id: string) => ({ model: mocks.gateway(id), currentKeyId: () => "key_gw" }),
}))
vi.mock("@nandobfer/integracoes/modules/integrations/ia/ai/catalog", () => ({ listAiModels: mocks.listModels }))

import { Experimental_DecisionRefusalError } from "ai"
import { assertDecisionLimits, decide, decisionCapabilitiesOf, fromSdkAnswer, toSdkQuestion, untilAborted } from "@nandobfer/integracoes/modules/integrations/ia/ai/decide"
import { decisionCostUsd, JEV_DECISION_CAPABILITIES, OPENAI_DECISION_MODELS } from "@nandobfer/integracoes/modules/integrations/ia/ai/decision-models"
import type { JevQuestion } from "@nandobfer/integracoes/modules/integrations/ia/ai/jev"

const questions: Record<string, JevQuestion> = {
    risco: { type: "noul", instructions: "É arriscado?", criteria: { true: "sim", false: "não" } },
    nota: { type: "score", instructions: "Nota de 0 a 2", criteria: ["baixa", "média", "alta"] },
    area: { type: "choice", instructions: "Qual área?", criteria: { ui: "interface", api: "servidor" } },
}
const tracking = { feature: "sentinel-agent-triage-score", subject: "wb-1" }

const sdkResult = (overrides: Record<string, unknown> = {}) => ({
    answers: {
        risco: { type: "boolean", probability: 0.8 },
        nota: { type: "score", score: 2, probabilities: { "0": 0.1, "1": 0.2, "2": 0.7 } },
        area: { type: "choice", choice: "api", probabilities: { ui: 0.3, api: 0.7 } },
    },
    usage: { inputTokens: 1000, outputTokens: 0, totalTokens: 1000 },
    providerMetadata: { google: { confidence: { nota: 0.9, area: 0.6 }, legend: { nota: { "2": "alta" } } } },
    response: { modelId: "gemini-decision-2", timestamp: new Date() },
    ...overrides,
})

beforeEach(() => {
    vi.clearAllMocks()
    mocks.gemini.mockImplementation((id: string) => ({ provider: "google", modelId: id }))
    mocks.openai.mockImplementation((id: string) => ({ provider: "openai", modelId: id }))
    mocks.gateway.mockImplementation((id: string) => ({ provider: "gateway", modelId: id }))
    mocks.decide.mockResolvedValue(sdkResult())
})

describe("mapeamento das perguntas e respostas", () => {
    it("noul vira boolean com os critérios; nota e escolha mantêm os critérios", () => {
        expect(toSdkQuestion(questions.risco!)).toEqual({ type: "boolean", instructions: "É arriscado?", criteria: { true: "sim", false: "não" } })
        expect(toSdkQuestion({ type: "noul", instructions: "x" })).toEqual({ type: "boolean", instructions: "x" })
        expect(toSdkQuestion(questions.nota!)).toEqual({ type: "score", instructions: "Nota de 0 a 2", criteria: ["baixa", "média", "alta"] })
        expect(toSdkQuestion(questions.area!)).toEqual({ type: "choice", instructions: "Qual área?", criteria: { ui: "interface", api: "servidor" } })
    })

    it("volta no formato do JEV, com a confiança do metadata ou null sem ela", () => {
        const meta = { openai: { confidence: { nota: 0.5 } } }
        expect(fromSdkAnswer("risco", { type: "boolean", probability: 0.2 }, meta)).toEqual({ type: "noul", noul: 0.2 })
        expect(fromSdkAnswer("nota", { type: "score", score: 1, probabilities: { "1": 1 } }, meta)).toEqual({ type: "score", score: 1, confidence: 0.5, legend: {}, probabilities: { "1": 1 } })
        expect(fromSdkAnswer("area", { type: "choice", choice: "ui" }, undefined)).toEqual({ type: "choice", choice: "ui", confidence: null, probabilities: {} })
        expect(fromSdkAnswer("area", { type: "refusal" }, undefined)).toBeNull()
    })
})

describe("decide()", () => {
    it("Gemini: chama a Decisions API pela fábrica do provedor e devolve as respostas no formato do JEV, com custo e consumo", async () => {
        const result = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: { item: "plano" }, questions })
        expect(mocks.gemini).toHaveBeenCalledWith("gemini-decision-2")
        const call = mocks.decide.mock.calls[0]![0]
        expect(call.questions.risco.type).toBe("boolean")
        expect(call.state).toEqual({ item: "plano" })
        expect(result.answers).toEqual({
            risco: { type: "noul", noul: 0.8 },
            nota: { type: "score", score: 2, confidence: 0.9, legend: { "2": "alta" }, probabilities: { "0": 0.1, "1": 0.2, "2": 0.7 } },
            area: { type: "choice", choice: "api", confidence: 0.6, probabilities: { ui: 0.3, api: 0.7 } },
        })
        expect(result.costUsd).toBeCloseTo(0.0001, 12)
        expect(result.apiKeyId).toBe("key_gemini")
        expect(mocks.consumption).toHaveBeenCalledOnce()
        expect(mocks.consumption).toHaveBeenCalledWith(expect.objectContaining({ provider: "gemini", origin: "sentinel-agent-triage-score", subject: "wb-1", model: "gemini-decision-2", inputTokens: 1000, apiKeyId: "key_gemini", dedupKey: expect.stringMatching(/^decision:/) }))
        expect(mocks.consumption.mock.calls[0]![0].costUsd).toBeCloseTo(0.0001, 12)
    })

    it("OpenAI e Gateway passam pela fábrica certa; o Gateway usa o custo cobrado informado na resposta", async () => {
        await decide({ provider: "openai", model: "gpt-6-luna", tracking, state: "texto", questions })
        expect(mocks.openai).toHaveBeenCalledWith("gpt-6-luna")
        mocks.listModels.mockResolvedValue([{ id: "google/gemini-decision-2", decision: { maxInputTokens: 262144, maxQuestions: null, questionTypes: ["noul", "score", "choice"], confidence: false, inputPricePerMillionUsd: 0.1, requestPriceUsd: null } }])
        mocks.decide.mockResolvedValue(sdkResult({ providerMetadata: { gateway: { cost: "0.0005" } } }))
        const result = await decide({ provider: "vercel-gateway", model: "google/gemini-decision-2", tracking, state: "texto", questions })
        expect(mocks.gateway).toHaveBeenCalledWith("google/gemini-decision-2")
        expect(result.costUsd).toBe(0.0005)
        expect(result.answers.nota).toMatchObject({ confidence: null })
    })

    it("JEV delega ao askJevSystemOne sem mudar o formato e devolve o custo da tabela", async () => {
        const answers = { risco: { type: "noul", noul: 0.4 } }
        mocks.jev.mockResolvedValue({ model: "jev-1.16.0", answers, usage: { input_tokens: 1_000_000, output_tokens: 3 }, apiKeyId: "key_jev" })
        const result = await decide({ provider: "jev", model: "jev-latest", tracking, state: "texto", questions: { risco: questions.risco! } })
        expect(mocks.jev).toHaveBeenCalledWith(expect.objectContaining({ model: "jev-latest", tracking, state: "texto" }))
        expect(result.answers).toEqual(answers)
        expect(result.model).toBe("jev-1.16.0")
        expect(result.costUsd).toBeCloseTo(0.042, 9)
        expect(result.apiKeyId).toBe("key_jev")
        // O JEV registra o próprio uso (ai_usage_logs): nada no consumo dos provedores.
        expect(mocks.decide).not.toHaveBeenCalled()
        expect(mocks.consumption).not.toHaveBeenCalled()
    })

    it("recusa do modelo deixa as perguntas sem resposta, sem lançar", async () => {
        mocks.decide.mockRejectedValue(new Experimental_DecisionRefusalError({ questionIds: ["risco"], provider: "google", modelId: "gemini-decision-2" }))
        const result = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "texto", questions })
        expect(result.answers).toEqual({})
        expect(result.refused).toEqual(["risco", "nota", "area"])
    })

    it("recusa com uso informado pelo provedor grava a chamada com o uso e devolve o custo (F4)", async () => {
        mocks.gemini.mockImplementation((id: string) => ({
            provider: "google",
            modelId: id,
            doDecide: async () => ({ answers: { risco: { type: "refusal" } }, usage: { inputTokens: 2000, outputTokens: 0 }, providerMetadata: {}, response: { modelId: "gemini-decision-2-001" } }),
        }))
        mocks.decide.mockImplementation(async ({ model }: { model: { doDecide: (options: unknown) => Promise<unknown> } }) => {
            await model.doDecide({})
            throw new Experimental_DecisionRefusalError({ questionIds: ["risco"], provider: "google", modelId: "gemini-decision-2" })
        })
        const result = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "texto", questions })
        expect(result.answers).toEqual({})
        expect(result.usage).toEqual({ inputTokens: 2000, outputTokens: 0 })
        expect(result.costUsd).toBeCloseTo(0.0002, 12)
        expect(mocks.consumption).toHaveBeenCalledOnce()
        expect(mocks.consumption).toHaveBeenCalledWith(expect.objectContaining({ provider: "gemini", origin: "sentinel-agent-triage-score", subject: "wb-1", model: "gemini-decision-2-001", inputTokens: 2000, apiKeyId: "key_gemini" }))
    })

    it("recusa sem uso disponível grava a chamada com valores desconhecidos (F4)", async () => {
        mocks.decide.mockRejectedValue(new Experimental_DecisionRefusalError({ questionIds: ["risco"], provider: "google", modelId: "gemini-decision-2" }))
        const result = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "texto", questions })
        expect(result.costUsd).toBeNull()
        expect(mocks.consumption).toHaveBeenCalledOnce()
        expect(mocks.consumption).toHaveBeenCalledWith(expect.objectContaining({ provider: "gemini", origin: "sentinel-agent-triage-score", subject: "wb-1", inputTokens: null, outputTokens: null, costUsd: null }))
    })

    it("HTTP 400 com trecho do estado na mensagem não copia o texto do provedor (F1)", async () => {
        mocks.decide.mockRejectedValue(Object.assign(new Error("Invalid state near: 'PLANO PRIVADO: migrar o banco de clientes'"), { name: "AI_APICallError", statusCode: 400 }))
        const error = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "PLANO PRIVADO: migrar o banco de clientes", questions }).then(
            () => new Error("não lançou"),
            (caught: unknown) => caught as Error,
        )
        expect(error.message).toBe("O Gemini recusou a decisão (HTTP 400)")
        expect(error.message).not.toContain("PLANO PRIVADO")
        mocks.decide.mockRejectedValue(new TypeError("fetch failed: PLANO PRIVADO"))
        await expect(decide({ provider: "openai", model: "gpt-6-luna", tracking, state: "x", questions })).rejects.toThrow(/^Falha do OpenAI na decisão \(TypeError\)$/)
    })

    it("a consulta ao catálogo do Gateway respeita o prazo: abortado, lança sem chamar o modelo (F2)", async () => {
        mocks.listModels.mockImplementation((_provider: string, options: { signal?: AbortSignal }) => new Promise((_resolve, reject) => options.signal?.addEventListener("abort", () => reject(new Error("catalog aborted")))))
        const controller = new AbortController()
        const pending = decide({ provider: "vercel-gateway", model: "google/gemini-decision-2", tracking, state: "texto", questions, signal: controller.signal })
        await new Promise((resolve) => setTimeout(resolve, 5))
        expect(mocks.listModels).toHaveBeenCalledWith("vercel-gateway", expect.objectContaining({ kind: "decision", signal: controller.signal }))
        controller.abort(Object.assign(new Error("timeout"), { name: "TimeoutError" }))
        await expect(pending).rejects.toThrow("A decisão do Vercel AI Gateway foi interrompida")
        expect(mocks.decide).not.toHaveBeenCalled()
    })

    it("a espera pelo catálogo termina no abort mesmo quando o catálogo ignora o sinal (F2)", async () => {
        mocks.listModels.mockImplementation(() => new Promise(() => undefined))
        const controller = new AbortController()
        const pending = decide({ provider: "vercel-gateway", model: "google/gemini-decision-2", tracking, state: "texto", questions, signal: controller.signal })
        controller.abort()
        await expect(pending).rejects.toThrow("interrompida")
        expect(mocks.decide).not.toHaveBeenCalled()
    })

    it("cancelado durante o carregamento do catálogo: não inicia a consulta e não deixa rejeição sem tratamento (F8)", async () => {
        const unhandled: unknown[] = []
        const onUnhandled = (reason: unknown) => unhandled.push(reason)
        process.on("unhandledRejection", onUnhandled)
        try {
            mocks.listModels.mockImplementation(() => Promise.reject(new Error("catalog aborted")))
            const controller = new AbortController()
            const pending = decisionCapabilitiesOf("vercel-gateway", "google/gemini-decision-2", controller.signal)
            controller.abort()
            await expect(pending).rejects.toThrow()
            expect(mocks.listModels).not.toHaveBeenCalled()
            await new Promise((resolve) => setTimeout(resolve, 10))
            expect(unhandled).toEqual([])
        } finally {
            process.off("unhandledRejection", onUnhandled)
        }
    })

    it("untilAborted com o sinal já abortado consome a rejeição da promessa recebida (F8)", async () => {
        const unhandled: unknown[] = []
        const onUnhandled = (reason: unknown) => unhandled.push(reason)
        process.on("unhandledRejection", onUnhandled)
        try {
            const controller = new AbortController()
            controller.abort()
            await expect(untilAborted(Promise.reject(new Error("consulta rejeitada")), controller.signal)).rejects.toMatchObject({ name: "AbortError" })
            await new Promise((resolve) => setTimeout(resolve, 10))
            expect(unhandled).toEqual([])
        } finally {
            process.off("unhandledRejection", onUnhandled)
        }
    })

    it("erro do provedor vira mensagem curta em pt-BR, sem o corpo da requisição", async () => {
        mocks.decide.mockRejectedValue(Object.assign(new Error("Unauthorized"), { statusCode: 401, requestBodyValues: { state: "segredo do prompt" } }))
        const error = await decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "segredo do prompt", questions }).then(
            () => new Error("não lançou"),
            (caught: unknown) => caught as Error,
        )
        expect(error.message).toBe("O Gemini recusou a API key (HTTP 401)")
        expect(error.message).not.toContain("segredo")
    })
})

describe("custo por faixa de entrada (F5)", () => {
    it("gpt-6-luna: até 272.000 tokens a US$ 0,10/M; a partir de 272.001 a entrada inteira a US$ 0,20/M", () => {
        const luna = OPENAI_DECISION_MODELS.find((spec) => spec.id === "gpt-6-luna")!
        expect(decisionCostUsd(luna, 272_000)).toBeCloseTo(0.0272, 12)
        expect(decisionCostUsd(luna, 272_001)).toBeCloseTo(0.0544002, 12)
        expect(decisionCostUsd(luna, 300_000)).toBeCloseTo(0.06, 12)
    })

    it("decide() devolve e registra o custo da faixa alcançada", async () => {
        mocks.decide.mockResolvedValue(sdkResult({ usage: { inputTokens: 300_000, outputTokens: 0, totalTokens: 300_000 }, providerMetadata: {} }))
        const result = await decide({ provider: "openai", model: "gpt-6-luna", tracking, state: "texto", questions })
        expect(result.costUsd).toBeCloseTo(0.06, 12)
        expect(mocks.consumption.mock.calls[0]![0].costUsd).toBeCloseTo(0.06, 12)
    })
})

describe("limites do modelo", () => {
    const capabilities = { ...JEV_DECISION_CAPABILITIES, maxQuestions: 2, maxInputTokens: 50 }

    it("perguntas acima do limite e estado acima dos tokens lançam antes da chamada", async () => {
        expect(() => assertDecisionLimits(capabilities, { model: "m", state: "x", questions }, "Gemini")).toThrow("3 perguntas passam do limite de 2")
        expect(() => assertDecisionLimits({ ...capabilities, maxQuestions: null }, { model: "m", state: "x".repeat(400), questions }, "Gemini")).toThrow("passa do limite de 50 tokens")
        await expect(decide({ provider: "gemini", model: "gemini-decision-2", tracking, state: "x".repeat(1_100_000), questions })).rejects.toThrow("262144 tokens")
        expect(mocks.decide).not.toHaveBeenCalled()
    })

    it("JEV: a estimativa local não barra a entrada; quem confere os limites é o provedor", async () => {
        mocks.jev.mockResolvedValue({ model: "jev-1.16.0", answers: { risco: { type: "noul", noul: 0.8 } }, usage: { input_tokens: 31_000, output_tokens: 0 } })
        const state = { memorias: "x".repeat(4 * 33_000) }
        const result = await decide({ provider: "jev", model: "jev-latest", tracking, state, questions: { risco: questions.risco! } })
        expect(result.answers.risco).toEqual({ type: "noul", noul: 0.8 })
        expect(mocks.jev).toHaveBeenCalledWith(expect.objectContaining({ state }))
    })

    it("limite desconhecido (null) não bloqueia", () => {
        expect(() => assertDecisionLimits({ ...capabilities, maxQuestions: null, maxInputTokens: null }, { model: "m", state: "x".repeat(10_000), questions }, "Gemini")).not.toThrow()
        expect(() => assertDecisionLimits(null, { model: "m", state: "x", questions }, "Gemini")).not.toThrow()
    })
})
