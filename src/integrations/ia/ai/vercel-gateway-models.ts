import { aiProviderSettingsLabel } from "../constants"
import { perMillion } from "./decision-models"
import type { AiStepCost } from "./provider-cost"
import { AI_DECISION_QUESTION_TYPES, type AiModelDto } from "./providers"

/**
 * Vercel AI Gateway (módulo PURO, OPE-230; formato do Zaturno): converte a lista `GET /v1/models` do Gateway em
 * modelos do app e lê o custo cobrado que o Gateway informa em cada passo (`providerMetadata.gateway.cost`).
 */

export { VERCEL_GATEWAY_BASE_URL, VERCEL_GATEWAY_CREDITS_URL, VERCEL_GATEWAY_MODELS_URL } from "./endpoints"

/** Esforços de raciocínio que a AI SDK aceita (opção `reasoning`); o Gateway informa quais cada modelo usa. */
export const VERCEL_GATEWAY_REASONING_LEVELS = ["none", "minimal", "low", "medium", "high", "xhigh"] as const
export type VercelGatewayReasoningLevel = (typeof VERCEL_GATEWAY_REASONING_LEVELS)[number]

export function isVercelGatewayReasoningLevel(value: string): value is VercelGatewayReasoningLevel {
    return (VERCEL_GATEWAY_REASONING_LEVELS as readonly string[]).includes(value)
}

/** Modelo como o Gateway devolve (só os campos usados). */
export interface VercelGatewayRawModel {
    id: string
    name?: string
    type?: string
    owned_by?: string
    context_window?: number
    reasoning_options?: { type?: string; values?: string[] }[]
    pricing?: { input?: string | number; output?: string | number; request?: string | number; input_tiers?: { cost?: string | number; min?: number; max?: number }[] }
}

/** Só modelos de linguagem (texto): o Gateway também lista embedding, imagem, vídeo, voz etc. */
export function isUsableVercelGatewayModel(raw: VercelGatewayRawModel): boolean {
    return typeof raw?.id === "string" && raw.id.includes("/") && (!raw.type || raw.type === "language")
}

/** Número em USD vindo do Gateway (texto como `"0.00849"` ou número); inválido = `null`. */
export function parseUsd(value: unknown): number | null {
    const number = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN
    return Number.isFinite(number) && number >= 0 ? number : null
}

export function toVercelGatewayModel(raw: VercelGatewayRawModel): AiModelDto {
    const efforts = (raw.reasoning_options ?? []).filter((option) => option?.type === "effort").flatMap((option) => option.values ?? [])
    return {
        id: raw.id,
        name: raw.name || raw.id,
        variants: [...new Set(efforts.filter(isVercelGatewayReasoningLevel))],
        group: raw.owned_by || raw.id.split("/")[0] || null,
        contextWindow: typeof raw.context_window === "number" ? raw.context_window : null,
        free: parseUsd(raw.pricing?.input) === 0 && parseUsd(raw.pricing?.output) === 0,
    }
}

export function toVercelGatewayModels(list: readonly VercelGatewayRawModel[]): AiModelDto[] {
    return list
        .filter(isUsableVercelGatewayModel)
        .map(toVercelGatewayModel)
        .sort((a, b) => a.id.localeCompare(b.id))
}

/** Modelos de decisão do Gateway: `type: "evaluation"` na lista (OPE-268). */
export function isVercelGatewayDecisionModel(raw: VercelGatewayRawModel): boolean {
    return typeof raw?.id === "string" && raw.id.includes("/") && raw.type === "evaluation"
}

/**
 * Modelo de decisão do Gateway com limites e preço da própria lista (`context_window`, `pricing.input` por token e
 * `pricing.request` por chamada). O Gateway não devolve a confiança nem informa o limite de perguntas.
 */
export function toVercelGatewayDecisionModel(raw: VercelGatewayRawModel): AiModelDto {
    const contextWindow = typeof raw.context_window === "number" && raw.context_window > 0 ? raw.context_window : null
    const inputPrice = parseUsd(raw.pricing?.input)
    const requestPrice = parseUsd(raw.pricing?.request)
    const tiers = (raw.pricing?.input_tiers ?? []).flatMap((tier) => {
        const price = perMillion(parseUsd(tier?.cost))
        return price !== null && typeof tier?.min === "number" && tier.min >= 0 ? [{ minTokens: tier.min, pricePerMillionUsd: price }] : []
    })
    return {
        id: raw.id,
        name: raw.name || raw.id,
        variants: [],
        group: raw.owned_by || raw.id.split("/")[0] || null,
        contextWindow,
        free: (inputPrice ?? 0) === 0 && (requestPrice ?? 0) === 0 && (inputPrice !== null || requestPrice !== null),
        modality: "decision",
        decision: {
            maxInputTokens: contextWindow,
            maxQuestions: null,
            questionTypes: [...AI_DECISION_QUESTION_TYPES],
            confidence: false,
            inputPricePerMillionUsd: perMillion(inputPrice),
            ...(tiers.length > 0 ? { inputPriceTiers: tiers } : {}),
            requestPriceUsd: requestPrice,
        },
    }
}

export function toVercelGatewayDecisionModels(list: readonly VercelGatewayRawModel[]): AiModelDto[] {
    return list
        .filter(isVercelGatewayDecisionModel)
        .map(toVercelGatewayDecisionModel)
        .sort((a, b) => a.id.localeCompare(b.id))
}

/**
 * Custo cobrado de um passo informado pelo Gateway (`providerMetadata.gateway.cost`, texto em USD). BYOK informa
 * `"0"`, que é custo conhecido. Sem custo (ou inválido), `null`. O custo cobrado também é o de tabela do passo.
 */
export function vercelGatewayStepCost(providerMetadata: unknown): AiStepCost | null {
    const gateway = (providerMetadata as { gateway?: unknown } | null | undefined)?.gateway
    const cost = gateway && typeof gateway === "object" ? parseUsd((gateway as Record<string, unknown>).cost) : null
    if (cost === null) return null
    return { costUsd: cost, billing: { source: "vercel-gateway", allowanceUsd: null, listCostUsd: cost } }
}

/** `{"balance":"95.5","total_used":"4.5"}` do `/v1/credits` (números em texto). */
export function toVercelGatewayCredits(body: unknown): { balance: number | null; totalUsed: number | null } {
    const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
    return { balance: parseUsd(record.balance), totalUsed: parseUsd(record.total_used ?? record.totalUsed) }
}

/** Mensagens acionáveis (pt-BR, sem a chave) para os status HTTP do Gateway. */
export function vercelGatewayStatusMessage(status: number): string | null {
    if (status === 401 || status === 403) return `O Vercel AI Gateway recusou a chave (HTTP ${status}): confira a chave em ${aiProviderSettingsLabel("Vercel AI Gateway")}`
    if (status === 402) return "Sem créditos no Vercel AI Gateway (HTTP 402): recarregue os créditos da conta"
    if (status === 429) return "Limite do Vercel AI Gateway atingido (HTTP 429): aguarde e tente de novo"
    return null
}

/** Saldo somado das chaves cadastradas (DTO da aba Consumo). */
export interface VercelGatewayCreditsDto {
    /** Soma dos saldos (USD) das chaves que responderam; `null` = nenhuma informou. */
    balance: number | null
    /** Soma do total usado (USD) das chaves que responderam; `null` = nenhuma informou. */
    totalUsed: number | null
    /** Quantas chaves entraram, quantas responderam e as que falharam (sem segredo). */
    keys: { total: number; ok: number; failures: { name: string; message: string }[] }
}
