import { JEV_INPUT_PRICE_PER_MILLION_USD } from "./jev-usage"
import type { AiDecisionCapabilities, AiDecisionQuestionType, AiModelDto } from "./providers"

/**
 * Modelos de decisão (módulo PURO, OPE-268): capacidades, limites e preço de cada modelo que responde perguntas
 * tipadas (sim/não, nota, escolha) com probabilidade, sem gerar texto. Só entra aqui o que foi comprovado, com a fonte
 * e a data da verificação; limite desconhecido fica `null`, nunca um valor inventado.
 */

export interface AiDecisionModelSpec extends AiDecisionCapabilities {
    id: string
    name: string
    /** De onde vieram os limites e o preço, e quando foram conferidos. */
    source: string
}

const ALL_TYPES: AiDecisionQuestionType[] = ["noul", "score", "choice"]

/** Gemini (Decisions API, `POST v1beta/decisions`, `@ai-sdk/google` ≥ 4.0.118). */
export const GEMINI_DECISION_MODELS: readonly AiDecisionModelSpec[] = [
    {
        id: "gemini-decision-2",
        name: "Gemini Decision 2",
        maxInputTokens: 262_144,
        maxQuestions: 1_000,
        questionTypes: ALL_TYPES,
        confidence: true,
        inputPricePerMillionUsd: 0.1,
        requestPriceUsd: null,
        source: "Gemini Decisions API (documentação) e GET ai-gateway.vercel.sh/v1/models, conferidos em 2026-12-21",
    },
    {
        id: "gemini-decision-1",
        name: "Gemini Decision 1",
        maxInputTokens: 262_144,
        maxQuestions: null,
        questionTypes: ALL_TYPES,
        confidence: true,
        inputPricePerMillionUsd: 0.1,
        requestPriceUsd: null,
        source: "GET ai-gateway.vercel.sh/v1/models (google/gemini-decision-1), conferido em 2026-12-21",
    },
]

/** OpenAI (`POST v1/decisions`). O mesmo id também é modelo de texto: a modalidade vai marcada na escolha. */
export const OPENAI_DECISION_MODELS: readonly AiDecisionModelSpec[] = [
    {
        id: "gpt-6-luna",
        name: "GPT-6 Luna (decisão)",
        maxInputTokens: 1_050_000,
        maxQuestions: null,
        questionTypes: ALL_TYPES,
        confidence: true,
        // Até 272 mil tokens de entrada; a partir de 272.001 a entrada inteira custa US$ 0,20/M (`input_tiers`).
        inputPricePerMillionUsd: 0.1,
        inputPriceTiers: [
            { minTokens: 0, pricePerMillionUsd: 0.1 },
            { minTokens: 272_001, pricePerMillionUsd: 0.2 },
        ],
        requestPriceUsd: null,
        source: "GET ai-gateway.vercel.sh/v1/models (openai/gpt-6-luna-decisions), conferido em 2026-12-21",
    },
]

/**
 * JEV (TypeSafe, `POST v1/systemone`): os modelos vêm da API; os limites valem para todos (docs.typesafe.ai/models,
 * conferido em 2026-12-22): 64 mil tokens por requisição e 32 mil para o estado + uma pergunta.
 */
export const JEV_DECISION_CAPABILITIES = {
    maxInputTokens: 64_000,
    maxQuestionTokens: 32_000,
    maxQuestions: null,
    questionTypes: ALL_TYPES,
    confidence: true,
    inputPricePerMillionUsd: JEV_INPUT_PRICE_PER_MILLION_USD,
    requestPriceUsd: null,
} satisfies AiDecisionCapabilities

/** Modelo de decisão no formato do catálogo. */
export function toDecisionModel(spec: AiDecisionModelSpec): AiModelDto {
    const { id, name, source: _source, ...decision } = spec
    return { id, name, variants: [], group: null, contextWindow: decision.maxInputTokens, free: false, modality: "decision", decision }
}

/**
 * Modelos de decisão de um provedor com lista fixa: se a API de modelos do provedor listar algum deles, vale a
 * interseção; se não listar nenhum (a API de modelos não traz os de decisão), vale a tabela.
 */
export function decisionModelsFrom(table: readonly AiDecisionModelSpec[], listedIds: readonly string[]): AiModelDto[] {
    const listed = new Set(listedIds)
    const present = table.filter((spec) => listed.has(spec.id))
    return (present.length > 0 ? present : table).map(toDecisionModel)
}

/** Preço por milhão de tokens a partir do preço por token do Gateway (texto como `"0.0000001"`). */
export function perMillion(value: number | null): number | null {
    return value === null ? null : Math.round(value * 1_000_000 * 1e9) / 1e9
}

/** Preço por milhão aplicado a uma entrada: a faixa de maior `minTokens` alcançada ou, sem faixas, o preço base. */
export function inputPricePerMillionFor(capabilities: Pick<AiDecisionCapabilities, "inputPricePerMillionUsd" | "inputPriceTiers">, inputTokens: number): number | null {
    const tier = (capabilities.inputPriceTiers ?? []).filter((item) => inputTokens >= item.minTokens).sort((a, b) => b.minTokens - a.minTokens)[0]
    return tier ? tier.pricePerMillionUsd : capabilities.inputPricePerMillionUsd
}

/** Custo de uma chamada de decisão: tokens de entrada × preço por milhão (da faixa) + preço por requisição (a saída é grátis). */
export function decisionCostUsd(capabilities: Pick<AiDecisionCapabilities, "inputPricePerMillionUsd" | "inputPriceTiers" | "requestPriceUsd">, inputTokens: number | null): number | null {
    const price = inputTokens !== null ? inputPricePerMillionFor(capabilities, inputTokens) : null
    const input = price !== null && inputTokens !== null ? (inputTokens * price) / 1_000_000 : null
    const request = capabilities.requestPriceUsd
    if (input === null && request === null) return null
    return (input ?? 0) + (request ?? 0)
}

/** Estimativa grosseira de tokens de um texto (4 caracteres por token), só para barrar estado acima do limite. */
export const estimateTokens = (text: string): number => Math.ceil(text.length / 4)
