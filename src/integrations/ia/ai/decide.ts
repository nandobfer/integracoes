import { randomUUID } from "node:crypto"
import type { Experimental_DecisionModel, Experimental_DecisionQuestion, Experimental_DecisionState, JSONValue } from "ai"
import { AiProviderError } from "./errors"
import { decisionCostUsd, estimateTokens, GEMINI_DECISION_MODELS, JEV_DECISION_CAPABILITIES, OPENAI_DECISION_MODELS } from "./decision-models"
import type { JevQuestion } from "./jev"
import type { JevUsageContext } from "./record-jev-usage"
import { getAiProvider, type AiDecisionCapabilities, type AiDecisionProviderId } from "./providers"

/**
 * Chamada única de decisão (OPE-268) — SOMENTE servidor. Recebe o modelo de decisão (`{ provider, model }`), o estado
 * e as perguntas no formato do JEV e devolve as respostas no formato do JEV, com consumo e custo da chamada. O JEV
 * segue pelo `askJevSystemOne`; Gemini, OpenAI e Vercel AI Gateway, pela `experimental_decide` da AI SDK, com o rodízio
 * das chaves em uso. Erros viram `AiProviderError` com mensagem curta em pt-BR, sem o corpo da requisição.
 */

export interface DecisionNoulAnswer {
    type: "noul"
    noul: number
}

export interface DecisionChoiceAnswer {
    type: "choice"
    choice: string
    /** Confiança da resposta; `null` quando o provedor não informa. */
    confidence: number | null
    probabilities: Record<string, number>
}

export interface DecisionScoreAnswer {
    type: "score"
    score: number
    confidence: number | null
    legend: Record<string, unknown>
    probabilities: Record<string, number>
}

export type DecisionAnswer = DecisionNoulAnswer | DecisionChoiceAnswer | DecisionScoreAnswer

export interface DecideInput {
    provider: AiDecisionProviderId
    model: string
    /** Feature e assunto do consumo (os mesmos do JEV). */
    tracking: JevUsageContext
    /** Estado avaliado: texto ou objeto JSON. */
    state: unknown
    questions: Record<string, JevQuestion>
    signal?: AbortSignal
}

export interface DecideResult {
    /** Modelo que respondeu. */
    model: string
    /** Respostas por pergunta; pergunta recusada pelo modelo fica de fora. */
    answers: Record<string, DecisionAnswer>
    /** Perguntas recusadas (conteúdo bloqueado pelo provedor). */
    refused: string[]
    usage: { inputTokens: number | null; outputTokens: number | null }
    costUsd: number | null
    apiKeyId: string | null
}

const LABELS: Record<AiDecisionProviderId, string> = { gemini: "Gemini", openai: "OpenAI", "vercel-gateway": "Vercel AI Gateway", jev: "JEV" }

// ── Mapeamento (puro) ────────────────────────────────────────────────────────

/** Pergunta do JEV → pergunta da AI SDK (`noul` vira `boolean`; nota e escolha mantêm os critérios). */
export function toSdkQuestion(question: JevQuestion): Experimental_DecisionQuestion {
    if (question.type === "noul") return { type: "boolean", instructions: question.instructions, ...(question.criteria ? { criteria: { true: question.criteria.true, false: question.criteria.false } } : {}) }
    if (question.type === "choice") return { type: "choice", instructions: question.instructions, criteria: question.criteria }
    return { type: "score", instructions: question.instructions, criteria: question.criteria }
}

/** Estado do JEV → estado da AI SDK (texto, objeto JSON ou um bloco JSON). */
export function toSdkState(state: unknown): Experimental_DecisionState {
    if (typeof state === "string") return state
    if (state && typeof state === "object" && !Array.isArray(state)) return state as Extract<Experimental_DecisionState, Readonly<Record<string, unknown>>>
    return [{ type: "json", value: (state ?? null) as JSONValue }]
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {})

/** Valor por pergunta em `providerMetadata.<provedor>.<campo>[id]` (Google e OpenAI informam a confiança ali). */
function metadataOf(providerMetadata: unknown, field: string, id: string): unknown {
    for (const meta of Object.values(record(providerMetadata))) {
        const values = record(record(meta)[field])
        if (id in values) return values[id]
    }
    return undefined
}

const probabilityOrNull = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null)

interface SdkAnswer {
    type: string
    probability?: number
    choice?: string
    score?: number
    probabilities?: Record<string, number>
}

/** Resposta da AI SDK → resposta no formato do JEV; tipo desconhecido (ex.: recusa) = `null`. */
export function fromSdkAnswer(id: string, answer: SdkAnswer | undefined, providerMetadata: unknown): DecisionAnswer | null {
    if (!answer) return null
    const confidence = probabilityOrNull(metadataOf(providerMetadata, "confidence", id))
    if (answer.type === "boolean" && typeof answer.probability === "number") return { type: "noul", noul: answer.probability }
    if (answer.type === "choice" && typeof answer.choice === "string") return { type: "choice", choice: answer.choice, confidence, probabilities: answer.probabilities ?? {} }
    if (answer.type === "score" && typeof answer.score === "number") return { type: "score", score: answer.score, confidence, legend: record(metadataOf(providerMetadata, "legend", id)), probabilities: answer.probabilities ?? {} }
    return null
}

/** Confere os limites do modelo antes de chamar; limite desconhecido (`null`) não bloqueia. */
export function assertDecisionLimits(capabilities: AiDecisionCapabilities | null, input: Pick<DecideInput, "state" | "questions" | "model">, label: string): void {
    if (!capabilities) return
    const count = Object.keys(input.questions).length
    if (capabilities.maxQuestions !== null && count > capabilities.maxQuestions) {
        throw new AiProviderError(`${label}: ${count} perguntas passam do limite de ${capabilities.maxQuestions} por chamada do modelo ${input.model}`)
    }
    for (const question of Object.values(input.questions)) {
        if (!capabilities.questionTypes.includes(question.type)) throw new AiProviderError(`${label}: o modelo ${input.model} não aceita perguntas do tipo ${question.type}`)
    }
    if (capabilities.maxInputTokens !== null) {
        const text = typeof input.state === "string" ? input.state : JSON.stringify(input.state ?? null)
        const tokens = estimateTokens(text) + estimateTokens(JSON.stringify(input.questions))
        if (tokens > capabilities.maxInputTokens) throw new AiProviderError(`${label}: a entrada (cerca de ${tokens} tokens) passa do limite de ${capabilities.maxInputTokens} tokens do modelo ${input.model}`)
    }
}

const isAbortError = (error: unknown): boolean => error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")

/**
 * Mensagem curta (pt-BR) de um erro do provedor, montada só com a classe e o status HTTP. O texto do erro da SDK ou
 * do provedor nunca é copiado: ele pode trazer trechos do estado enviado (plano, diff) e iria para logs e histórico.
 */
export function decisionErrorMessage(error: unknown, label: string, gatewayStatusMessage?: (status: number) => string | null): string {
    if (error instanceof AiProviderError) return error.message
    const status = (error as { statusCode?: unknown } | null)?.statusCode
    if (typeof status === "number") {
        const known = gatewayStatusMessage?.(status)
        if (known) return known
        if (status === 401 || status === 403) return `O ${label} recusou a API key (HTTP ${status})`
        if (status === 429) return `Limite do ${label} atingido (HTTP 429): aguarde e tente de novo`
        if (status >= 500) return `O ${label} está indisponível (HTTP ${status})`
        return `O ${label} recusou a decisão (HTTP ${status})`
    }
    if (isAbortError(error)) return `A decisão do ${label} foi interrompida (tempo esgotado ou cancelamento)`
    const name = error instanceof Error && /^[A-Za-z_$][\w$]{0,60}$/.test(error.name) ? error.name : "Erro"
    return `Falha do ${label} na decisão (${name})`
}

/** Erro de cancelamento a partir do sinal (o motivo do sinal, quando é um erro). */
function abortErrorOf(signal: AbortSignal): Error {
    if (signal.reason instanceof Error) return signal.reason
    const error = new Error("Operação interrompida")
    error.name = "AbortError"
    return error
}

/**
 * Espera a promessa, mas desiste assim que o sinal for abortado (prazo da chamada ou cancelamento). A rejeição da
 * promessa abandonada é sempre consumida (inclusive com o sinal já abortado): nunca vira rejeição sem tratamento.
 */
export function untilAborted<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
    if (!signal) return promise
    if (signal.aborted) {
        promise.catch(() => undefined)
        return Promise.reject(abortErrorOf(signal))
    }
    return new Promise<T>((resolve, reject) => {
        const onAbort = () => reject(abortErrorOf(signal))
        signal.addEventListener("abort", onAbort, { once: true })
        promise.then(
            (value) => {
                signal.removeEventListener("abort", onAbort)
                resolve(value)
            },
            (error: unknown) => {
                signal.removeEventListener("abort", onAbort)
                reject(error)
            },
        )
    })
}

// ── Capacidades ──────────────────────────────────────────────────────────────

/**
 * Capacidades do modelo: tabela (Gemini, OpenAI, JEV) ou a lista do Gateway; desconhecido = `null`. A consulta ao
 * catálogo do Gateway respeita o sinal: abortada (prazo ou cancelamento), lança em vez de virar "desconhecido".
 */
export async function decisionCapabilitiesOf(provider: AiDecisionProviderId, model: string, signal?: AbortSignal): Promise<AiDecisionCapabilities | null> {
    if (provider === "jev") return JEV_DECISION_CAPABILITIES
    if (provider === "gemini") return GEMINI_DECISION_MODELS.find((spec) => spec.id === model) ?? null
    if (provider === "openai") return OPENAI_DECISION_MODELS.find((spec) => spec.id === model) ?? null
    signal?.throwIfAborted()
    try {
        const { listAiModels } = await import("./catalog")
        // Cancelado durante o import: não inicia a consulta ao catálogo.
        signal?.throwIfAborted()
        const models = await untilAborted(listAiModels("vercel-gateway", { kind: "decision", signal }), signal)
        return models.find((item) => item.id === model)?.decision ?? null
    } catch (error) {
        if (signal?.aborted) throw error
        return null
    }
}

// ── Chamada ──────────────────────────────────────────────────────────────────

async function createDecisionModel(provider: Exclude<AiDecisionProviderId, "jev">, model: string): Promise<{ model: Exclude<Experimental_DecisionModel, string>; currentKeyId: () => string }> {
    if (provider === "gemini") {
        const { createGeminiProvider } = await import("./gemini")
        const { provider: client, currentKeyId } = await createGeminiProvider()
        return { model: client.decisionModel(model), currentKeyId }
    }
    if (provider === "openai") {
        const { createOpenaiProvider } = await import("./openai")
        const { provider: client, currentKeyId } = await createOpenaiProvider()
        return { model: client.decisionModel(model), currentKeyId }
    }
    const { createVercelGatewayDecisionModel } = await import("./vercel-gateway")
    return createVercelGatewayDecisionModel(model)
}

interface RawDecision {
    usage?: { inputTokens?: number; outputTokens?: number }
    providerMetadata?: unknown
    response?: { modelId?: string }
}

/** Cópia do modelo de decisão que entrega a resposta bruta do provedor (`doDecide`/`doEvaluate`) antes da AI SDK. */
export function observeDecisionModel<M extends object>(model: M, onResult: (raw: RawDecision) => void): M {
    const source = model as unknown as Record<string, unknown>
    const wrap = (name: "doDecide" | "doEvaluate") => {
        const method = source[name]
        if (typeof method !== "function") return {}
        return {
            [name]: async (options: unknown) => {
                const result = (await (method as (options: unknown) => PromiseLike<RawDecision>).call(model, options)) as RawDecision
                onResult(result)
                return result
            },
        }
    }
    return { specificationVersion: source.specificationVersion, provider: source.provider, modelId: source.modelId, supportedQuestionTypes: source.supportedQuestionTypes, ...wrap("doDecide"), ...wrap("doEvaluate") } as unknown as M
}

async function decideWithJev(input: DecideInput, capabilities: AiDecisionCapabilities): Promise<DecideResult> {
    const { askJevSystemOne } = await import("./jev")
    const body = await askJevSystemOne({ model: input.model, tracking: input.tracking, state: input.state, questions: input.questions, signal: input.signal })
    const answers: Record<string, DecisionAnswer> = {}
    for (const [id, answer] of Object.entries(body.answers ?? {})) answers[id] = answer
    const inputTokens = typeof body.usage?.input_tokens === "number" ? body.usage.input_tokens : null
    const outputTokens = typeof body.usage?.output_tokens === "number" ? body.usage.output_tokens : null
    const refused = Object.keys(input.questions).filter((id) => !(id in answers))
    return { model: body.model || input.model, answers, refused, usage: { inputTokens, outputTokens }, costUsd: decisionCostUsd(capabilities, inputTokens), apiKeyId: body.apiKeyId ?? null }
}

/**
 * Faz as perguntas ao modelo de decisão e devolve as respostas no formato do JEV. O consumo é registrado por chamada
 * (JEV em `ai_usage_logs`; os demais no consumo do provedor) e o custo volta em `costUsd` para o consumidor somar.
 */
export async function decide(input: DecideInput): Promise<DecideResult> {
    const label = LABELS[input.provider] ?? getAiProvider(input.provider).name
    let capabilities: AiDecisionCapabilities | null
    try {
        capabilities = await decisionCapabilitiesOf(input.provider, input.model, input.signal)
    } catch (error) {
        throw new AiProviderError(decisionErrorMessage(error, label))
    }
    // O JEV conta os tokens e recusa sem cobrar (`max_tokens_exceeded`): a estimativa local barraria entradas que ele aceita.
    assertDecisionLimits(input.provider === "jev" && capabilities ? { ...capabilities, maxInputTokens: null } : capabilities, input, label)
    if (input.provider === "jev") return decideWithJev(input, capabilities ?? JEV_DECISION_CAPABILITIES)

    const { experimental_decide, Experimental_DecisionRefusalError } = await import("ai")
    const { recordDecisionUsage } = await import("./record-decision-usage")
    const { vercelGatewayStatusMessage, vercelGatewayStepCost } = await import("./vercel-gateway-models")
    const gatewayMessage = input.provider === "vercel-gateway" ? vercelGatewayStatusMessage : undefined
    let prepared: Awaited<ReturnType<typeof createDecisionModel>>
    try {
        prepared = await createDecisionModel(input.provider, input.model)
    } catch (error) {
        throw new AiProviderError(decisionErrorMessage(error, label, gatewayMessage))
    }
    const questions = Object.fromEntries(Object.entries(input.questions).map(([id, question]) => [id, toSdkQuestion(question)]))
    const costOf = (inputTokens: number | null, providerMetadata: unknown): number | null => {
        const charged = input.provider === "vercel-gateway" ? (vercelGatewayStepCost(providerMetadata as Parameters<typeof vercelGatewayStepCost>[0])?.costUsd ?? null) : null
        return charged ?? (capabilities ? decisionCostUsd(capabilities, inputTokens) : null)
    }
    // A recusa é lançada pela AI SDK depois da resposta do provedor, sem o uso: guardo a resposta bruta para registrar a
    // chamada (e somar o custo) mesmo quando o conteúdo é bloqueado.
    const captured: { raw: RawDecision | null } = { raw: null }
    const observed = observeDecisionModel(prepared.model, (raw) => {
        captured.raw = raw
    })
    try {
        const result = await experimental_decide({ model: observed, state: toSdkState(input.state), questions, abortSignal: input.signal })
        const answers: Record<string, DecisionAnswer> = {}
        const refused: string[] = []
        for (const id of Object.keys(input.questions)) {
            const answer = fromSdkAnswer(id, (result.answers as Record<string, SdkAnswer | undefined>)[id], result.providerMetadata)
            if (answer) answers[id] = answer
            else refused.push(id)
        }
        const inputTokens = result.usage.inputTokens ?? null
        const outputTokens = result.usage.outputTokens ?? null
        const costUsd = costOf(inputTokens, result.providerMetadata)
        const apiKeyId = prepared.currentKeyId()
        const model = result.response.modelId || input.model
        await recordDecisionUsage({ dedupKey: `decision:${randomUUID()}`, provider: input.provider, feature: input.tracking.feature, subject: input.tracking.subject, model, inputTokens, outputTokens, costUsd, apiKeyId })
        return { model, answers, refused, usage: { inputTokens, outputTokens }, costUsd, apiKeyId }
    } catch (error) {
        // Recusa (conteúdo bloqueado): a AI SDK descarta as respostas; as perguntas ficam sem resposta.
        if (Experimental_DecisionRefusalError.isInstance(error)) {
            const answered = captured.raw
            const inputTokens = typeof answered?.usage?.inputTokens === "number" ? answered.usage.inputTokens : null
            const outputTokens = typeof answered?.usage?.outputTokens === "number" ? answered.usage.outputTokens : null
            // Uso desconhecido: só o custo que o Gateway informou; sem ele, custo desconhecido (`null`), nunca zero.
            const costUsd = inputTokens === null ? (input.provider === "vercel-gateway" ? (vercelGatewayStepCost(answered?.providerMetadata as Parameters<typeof vercelGatewayStepCost>[0])?.costUsd ?? null) : null) : costOf(inputTokens, answered?.providerMetadata)
            const apiKeyId = prepared.currentKeyId()
            const model = answered?.response?.modelId || input.model
            await recordDecisionUsage({ dedupKey: `decision:${randomUUID()}`, provider: input.provider, feature: input.tracking.feature, subject: input.tracking.subject, model, inputTokens, outputTokens, costUsd, apiKeyId })
            return { model, answers: {}, refused: Object.keys(input.questions), usage: { inputTokens, outputTokens }, costUsd, apiKeyId }
        }
        throw new AiProviderError(decisionErrorMessage(error, label, gatewayMessage))
    }
}
