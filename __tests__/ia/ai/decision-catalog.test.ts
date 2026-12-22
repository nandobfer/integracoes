import "../../helpers/opex-runtime"
import { describe, expect, it } from "vitest"

/** OPE-268: modelos de decisão no catálogo — tabela, Gateway (`evaluation`), provedores que listam e escolha com modalidade. */

import { supportsDecisionModels } from "@nandobfer/integracoes/modules/integrations/ia/ai/catalog"
import { decisionCostUsd, decisionModelsFrom, GEMINI_DECISION_MODELS, perMillion } from "@nandobfer/integracoes/modules/integrations/ia/ai/decision-models"
import { toVercelGatewayDecisionModels, toVercelGatewayModels } from "@nandobfer/integracoes/modules/integrations/ia/ai/vercel-gateway-models"
import { toJevModel } from "@nandobfer/integracoes/modules/integrations/ia/ai/jev"
import { fallbackConflict, normalizeFallbacks, sameModelChoice } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/model-fallbacks"

const gatewayList = [
    { id: "openai/gpt-6", type: "language", owned_by: "openai", pricing: { input: "0.000002", output: "0.00001" } },
    { id: "google/gemini-decision-2", name: "Gemini Decision 2", type: "evaluation", owned_by: "google", context_window: 262144, pricing: { input: "0.0000001", output: "0" } },
    { id: "parallel/parallel-decisions-fast", name: "Decisions Fast", type: "evaluation", owned_by: "parallel", context_window: 32000, pricing: { request: "0.001" } },
    { id: "microsoft/decision-1.1", type: "evaluation", context_window: 0, pricing: { input: "0.000000042", output: "0" } },
]

describe("catálogo de decisão", () => {
    it("Gemini, OpenAI, Gateway e JEV listam decisão; Anthropic e os demais não", () => {
        expect(["gemini", "openai", "vercel-gateway", "jev"].every((id) => supportsDecisionModels(id as never))).toBe(true)
        // Só saída estruturada (sem probabilidade calibrada): fica de fora. Se passar a listar, este caso fica vermelho.
        expect(supportsDecisionModels("anthropic")).toBe(false)
        expect(supportsDecisionModels("deepseek")).toBe(false)
        expect(supportsDecisionModels("opencode")).toBe(false)
    })

    it("o Gateway lista só `evaluation` como decisão, com limites e o preço por requisição", () => {
        const decision = toVercelGatewayDecisionModels(gatewayList)
        expect(decision.map((model) => model.id)).toEqual(["google/gemini-decision-2", "microsoft/decision-1.1", "parallel/parallel-decisions-fast"])
        expect(decision[0]).toMatchObject({ modality: "decision", contextWindow: 262144, decision: { maxInputTokens: 262144, inputPricePerMillionUsd: 0.1, requestPriceUsd: null, confidence: false } })
        expect(decision[1]!.decision!.maxInputTokens).toBeNull()
        expect(decision[2]!.decision).toMatchObject({ inputPricePerMillionUsd: null, requestPriceUsd: 0.001 })
        // A lista de texto continua sem os de decisão.
        expect(toVercelGatewayModels(gatewayList).map((model) => model.id)).toEqual(["openai/gpt-6"])
    })

    it("o Gateway leva as faixas de preço (`input_tiers`) e o custo usa a faixa alcançada (F5)", () => {
        const [luna] = toVercelGatewayDecisionModels([
            { id: "openai/gpt-6-luna-decisions", type: "evaluation", context_window: 1_050_000, pricing: { input: "0.0000001", input_tiers: [{ cost: "0.0000001", min: 0, max: 272001 }, { cost: "0.0000002", min: 272001 }] } },
        ])
        expect(luna!.decision!.inputPriceTiers).toEqual([
            { minTokens: 0, pricePerMillionUsd: 0.1 },
            { minTokens: 272_001, pricePerMillionUsd: 0.2 },
        ])
        expect(decisionCostUsd(luna!.decision!, 100_000)).toBeCloseTo(0.01, 12)
        expect(decisionCostUsd(luna!.decision!, 300_000)).toBeCloseTo(0.06, 12)
    })

    it("tabela fixa: interseção com a lista do provedor quando ela traz os de decisão; senão, a tabela", () => {
        expect(decisionModelsFrom(GEMINI_DECISION_MODELS, ["gemini-3-pro", "gemini-decision-2"]).map((model) => model.id)).toEqual(["gemini-decision-2"])
        expect(decisionModelsFrom(GEMINI_DECISION_MODELS, ["gemini-3-pro"]).map((model) => model.id)).toEqual(["gemini-decision-2", "gemini-decision-1"])
        expect(decisionModelsFrom(GEMINI_DECISION_MODELS, [])[0]).toMatchObject({ modality: "decision", decision: { maxQuestions: 1000, maxInputTokens: 262144 } })
    })

    it("o JEV é só decisão, com os limites próprios", () => {
        expect(toJevModel({ name: "jev-latest" })).toMatchObject({ modality: "decision", contextWindow: 32000, decision: { maxInputTokens: 64000, maxQuestionTokens: 32000 } })
    })

    it("custo: tokens de entrada × preço por milhão + preço por requisição; sem preço = null", () => {
        expect(decisionCostUsd({ inputPricePerMillionUsd: 0.1, requestPriceUsd: null }, 2_000_000)).toBeCloseTo(0.2, 12)
        expect(decisionCostUsd({ inputPricePerMillionUsd: null, requestPriceUsd: 0.001 }, null)).toBe(0.001)
        expect(decisionCostUsd({ inputPricePerMillionUsd: null, requestPriceUsd: null }, 10)).toBeNull()
        expect(perMillion(0.0000001)).toBe(0.1)
    })
})

describe("escolha com modalidade", () => {
    it("o mesmo id em texto e decisão são escolhas diferentes (openai/gpt-6-luna)", () => {
        const text = { model: "openai/gpt-6-luna", variant: null }
        const decision = { model: "openai/gpt-6-luna", variant: null, modality: "decision" as const }
        expect(sameModelChoice(text, decision)).toBe(false)
        expect(sameModelChoice(text, { ...text, modality: "text" })).toBe(true)
        expect(fallbackConflict([decision], 0, text)).toBeNull()
        expect(fallbackConflict([decision], 0, decision)).toBe("primary")
    })

    it("a lista gravada mantém só a marca de decisão", () => {
        expect(normalizeFallbacks([{ model: "gemini/gemini-decision-2", variant: "", modality: "decision" }, { model: "gemini/x", variant: null, modality: "text" }])).toEqual([
            { model: "gemini/gemini-decision-2", variant: null, modality: "decision" },
            { model: "gemini/x", variant: null },
        ])
    })
})
