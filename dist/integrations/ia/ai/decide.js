import { randomUUID } from "node:crypto";
import { AiProviderError } from "./errors.js";
import { decisionCostUsd, estimateTokens, GEMINI_DECISION_MODELS, JEV_DECISION_CAPABILITIES, OPENAI_DECISION_MODELS } from "./decision-models.js";
import { getAiProvider } from "./providers.js";
const LABELS = { gemini: "Gemini", openai: "OpenAI", "vercel-gateway": "Vercel AI Gateway", jev: "JEV" };
// ── Mapeamento (puro) ────────────────────────────────────────────────────────
/** Pergunta do JEV → pergunta da AI SDK (`noul` vira `boolean`; nota e escolha mantêm os critérios). */
export function toSdkQuestion(question) {
    if (question.type === "noul")
        return { type: "boolean", instructions: question.instructions, ...(question.criteria ? { criteria: { true: question.criteria.true, false: question.criteria.false } } : {}) };
    if (question.type === "choice")
        return { type: "choice", instructions: question.instructions, criteria: question.criteria };
    return { type: "score", instructions: question.instructions, criteria: question.criteria };
}
/** Estado do JEV → estado da AI SDK (texto, objeto JSON ou um bloco JSON). */
export function toSdkState(state) {
    if (typeof state === "string")
        return state;
    if (state && typeof state === "object" && !Array.isArray(state))
        return state;
    return [{ type: "json", value: (state ?? null) }];
}
const record = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
/** Valor por pergunta em `providerMetadata.<provedor>.<campo>[id]` (Google e OpenAI informam a confiança ali). */
function metadataOf(providerMetadata, field, id) {
    for (const meta of Object.values(record(providerMetadata))) {
        const values = record(record(meta)[field]);
        if (id in values)
            return values[id];
    }
    return undefined;
}
const probabilityOrNull = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
/** Resposta da AI SDK → resposta no formato do JEV; tipo desconhecido (ex.: recusa) = `null`. */
export function fromSdkAnswer(id, answer, providerMetadata) {
    if (!answer)
        return null;
    const confidence = probabilityOrNull(metadataOf(providerMetadata, "confidence", id));
    if (answer.type === "boolean" && typeof answer.probability === "number")
        return { type: "noul", noul: answer.probability };
    if (answer.type === "choice" && typeof answer.choice === "string")
        return { type: "choice", choice: answer.choice, confidence, probabilities: answer.probabilities ?? {} };
    if (answer.type === "score" && typeof answer.score === "number")
        return { type: "score", score: answer.score, confidence, legend: record(metadataOf(providerMetadata, "legend", id)), probabilities: answer.probabilities ?? {} };
    return null;
}
/** Confere os limites do modelo antes de chamar; limite desconhecido (`null`) não bloqueia. */
export function assertDecisionLimits(capabilities, input, label) {
    if (!capabilities)
        return;
    const count = Object.keys(input.questions).length;
    if (capabilities.maxQuestions !== null && count > capabilities.maxQuestions) {
        throw new AiProviderError(`${label}: ${count} perguntas passam do limite de ${capabilities.maxQuestions} por chamada do modelo ${input.model}`);
    }
    for (const question of Object.values(input.questions)) {
        if (!capabilities.questionTypes.includes(question.type))
            throw new AiProviderError(`${label}: o modelo ${input.model} não aceita perguntas do tipo ${question.type}`);
    }
    if (capabilities.maxInputTokens !== null) {
        const text = typeof input.state === "string" ? input.state : JSON.stringify(input.state ?? null);
        const tokens = estimateTokens(text) + estimateTokens(JSON.stringify(input.questions));
        if (tokens > capabilities.maxInputTokens)
            throw new AiProviderError(`${label}: a entrada (cerca de ${tokens} tokens) passa do limite de ${capabilities.maxInputTokens} tokens do modelo ${input.model}`);
    }
}
const isAbortError = (error) => error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
/**
 * Mensagem curta (pt-BR) de um erro do provedor, montada só com a classe e o status HTTP. O texto do erro da SDK ou
 * do provedor nunca é copiado: ele pode trazer trechos do estado enviado (plano, diff) e iria para logs e histórico.
 */
export function decisionErrorMessage(error, label, gatewayStatusMessage) {
    if (error instanceof AiProviderError)
        return error.message;
    const status = error?.statusCode;
    if (typeof status === "number") {
        const known = gatewayStatusMessage?.(status);
        if (known)
            return known;
        if (status === 401 || status === 403)
            return `O ${label} recusou a API key (HTTP ${status})`;
        if (status === 429)
            return `Limite do ${label} atingido (HTTP 429): aguarde e tente de novo`;
        if (status >= 500)
            return `O ${label} está indisponível (HTTP ${status})`;
        return `O ${label} recusou a decisão (HTTP ${status})`;
    }
    if (isAbortError(error))
        return `A decisão do ${label} foi interrompida (tempo esgotado ou cancelamento)`;
    const name = error instanceof Error && /^[A-Za-z_$][\w$]{0,60}$/.test(error.name) ? error.name : "Erro";
    return `Falha do ${label} na decisão (${name})`;
}
/** Erro de cancelamento a partir do sinal (o motivo do sinal, quando é um erro). */
function abortErrorOf(signal) {
    if (signal.reason instanceof Error)
        return signal.reason;
    const error = new Error("Operação interrompida");
    error.name = "AbortError";
    return error;
}
/**
 * Espera a promessa, mas desiste assim que o sinal for abortado (prazo da chamada ou cancelamento). A rejeição da
 * promessa abandonada é sempre consumida (inclusive com o sinal já abortado): nunca vira rejeição sem tratamento.
 */
export function untilAborted(promise, signal) {
    if (!signal)
        return promise;
    if (signal.aborted) {
        promise.catch(() => undefined);
        return Promise.reject(abortErrorOf(signal));
    }
    return new Promise((resolve, reject) => {
        const onAbort = () => reject(abortErrorOf(signal));
        signal.addEventListener("abort", onAbort, { once: true });
        promise.then((value) => {
            signal.removeEventListener("abort", onAbort);
            resolve(value);
        }, (error) => {
            signal.removeEventListener("abort", onAbort);
            reject(error);
        });
    });
}
// ── Capacidades ──────────────────────────────────────────────────────────────
/**
 * Capacidades do modelo: tabela (Gemini, OpenAI, JEV) ou a lista do Gateway; desconhecido = `null`. A consulta ao
 * catálogo do Gateway respeita o sinal: abortada (prazo ou cancelamento), lança em vez de virar "desconhecido".
 */
export async function decisionCapabilitiesOf(provider, model, signal) {
    if (provider === "jev")
        return JEV_DECISION_CAPABILITIES;
    if (provider === "gemini")
        return GEMINI_DECISION_MODELS.find((spec) => spec.id === model) ?? null;
    if (provider === "openai")
        return OPENAI_DECISION_MODELS.find((spec) => spec.id === model) ?? null;
    signal?.throwIfAborted();
    try {
        const { listAiModels } = await import("./catalog.js");
        // Cancelado durante o import: não inicia a consulta ao catálogo.
        signal?.throwIfAborted();
        const models = await untilAborted(listAiModels("vercel-gateway", { kind: "decision", signal }), signal);
        return models.find((item) => item.id === model)?.decision ?? null;
    }
    catch (error) {
        if (signal?.aborted)
            throw error;
        return null;
    }
}
// ── Chamada ──────────────────────────────────────────────────────────────────
async function createDecisionModel(provider, model) {
    if (provider === "gemini") {
        const { createGeminiProvider } = await import("./gemini.js");
        const { provider: client, currentKeyId } = await createGeminiProvider();
        return { model: client.decisionModel(model), currentKeyId };
    }
    if (provider === "openai") {
        const { createOpenaiProvider } = await import("./openai.js");
        const { provider: client, currentKeyId } = await createOpenaiProvider();
        return { model: client.decisionModel(model), currentKeyId };
    }
    const { createVercelGatewayDecisionModel } = await import("./vercel-gateway.js");
    return createVercelGatewayDecisionModel(model);
}
/** Cópia do modelo de decisão que entrega a resposta bruta do provedor (`doDecide`/`doEvaluate`) antes da AI SDK. */
export function observeDecisionModel(model, onResult) {
    const source = model;
    const wrap = (name) => {
        const method = source[name];
        if (typeof method !== "function")
            return {};
        return {
            [name]: async (options) => {
                const result = (await method.call(model, options));
                onResult(result);
                return result;
            },
        };
    };
    return { specificationVersion: source.specificationVersion, provider: source.provider, modelId: source.modelId, supportedQuestionTypes: source.supportedQuestionTypes, ...wrap("doDecide"), ...wrap("doEvaluate") };
}
async function decideWithJev(input, capabilities) {
    const { askJevSystemOne } = await import("./jev.js");
    const body = await askJevSystemOne({ model: input.model, tracking: input.tracking, state: input.state, questions: input.questions, signal: input.signal });
    const answers = {};
    for (const [id, answer] of Object.entries(body.answers ?? {}))
        answers[id] = answer;
    const inputTokens = typeof body.usage?.input_tokens === "number" ? body.usage.input_tokens : null;
    const outputTokens = typeof body.usage?.output_tokens === "number" ? body.usage.output_tokens : null;
    const refused = Object.keys(input.questions).filter((id) => !(id in answers));
    return { model: body.model || input.model, answers, refused, usage: { inputTokens, outputTokens }, costUsd: decisionCostUsd(capabilities, inputTokens), apiKeyId: body.apiKeyId ?? null };
}
/**
 * Faz as perguntas ao modelo de decisão e devolve as respostas no formato do JEV. O consumo é registrado por chamada
 * (JEV em `ai_usage_logs`; os demais no consumo do provedor) e o custo volta em `costUsd` para o consumidor somar.
 */
export async function decide(input) {
    const label = LABELS[input.provider] ?? getAiProvider(input.provider).name;
    let capabilities;
    try {
        capabilities = await decisionCapabilitiesOf(input.provider, input.model, input.signal);
    }
    catch (error) {
        throw new AiProviderError(decisionErrorMessage(error, label));
    }
    // O JEV conta os tokens e recusa sem cobrar (`max_tokens_exceeded`): a estimativa local barraria entradas que ele aceita.
    assertDecisionLimits(input.provider === "jev" && capabilities ? { ...capabilities, maxInputTokens: null } : capabilities, input, label);
    if (input.provider === "jev")
        return decideWithJev(input, capabilities ?? JEV_DECISION_CAPABILITIES);
    const { experimental_decide, Experimental_DecisionRefusalError } = await import("ai");
    const { recordDecisionUsage } = await import("./record-decision-usage.js");
    const { vercelGatewayStatusMessage, vercelGatewayStepCost } = await import("./vercel-gateway-models.js");
    const gatewayMessage = input.provider === "vercel-gateway" ? vercelGatewayStatusMessage : undefined;
    let prepared;
    try {
        prepared = await createDecisionModel(input.provider, input.model);
    }
    catch (error) {
        throw new AiProviderError(decisionErrorMessage(error, label, gatewayMessage));
    }
    const questions = Object.fromEntries(Object.entries(input.questions).map(([id, question]) => [id, toSdkQuestion(question)]));
    const costOf = (inputTokens, providerMetadata) => {
        const charged = input.provider === "vercel-gateway" ? (vercelGatewayStepCost(providerMetadata)?.costUsd ?? null) : null;
        return charged ?? (capabilities ? decisionCostUsd(capabilities, inputTokens) : null);
    };
    // A recusa é lançada pela AI SDK depois da resposta do provedor, sem o uso: guardo a resposta bruta para registrar a
    // chamada (e somar o custo) mesmo quando o conteúdo é bloqueado.
    const captured = { raw: null };
    const observed = observeDecisionModel(prepared.model, (raw) => {
        captured.raw = raw;
    });
    try {
        const result = await experimental_decide({ model: observed, state: toSdkState(input.state), questions, abortSignal: input.signal });
        const answers = {};
        const refused = [];
        for (const id of Object.keys(input.questions)) {
            const answer = fromSdkAnswer(id, result.answers[id], result.providerMetadata);
            if (answer)
                answers[id] = answer;
            else
                refused.push(id);
        }
        const inputTokens = result.usage.inputTokens ?? null;
        const outputTokens = result.usage.outputTokens ?? null;
        const costUsd = costOf(inputTokens, result.providerMetadata);
        const apiKeyId = prepared.currentKeyId();
        const model = result.response.modelId || input.model;
        await recordDecisionUsage({ dedupKey: `decision:${randomUUID()}`, provider: input.provider, feature: input.tracking.feature, subject: input.tracking.subject, model, inputTokens, outputTokens, costUsd, apiKeyId });
        return { model, answers, refused, usage: { inputTokens, outputTokens }, costUsd, apiKeyId };
    }
    catch (error) {
        // Recusa (conteúdo bloqueado): a AI SDK descarta as respostas; as perguntas ficam sem resposta.
        if (Experimental_DecisionRefusalError.isInstance(error)) {
            const answered = captured.raw;
            const inputTokens = typeof answered?.usage?.inputTokens === "number" ? answered.usage.inputTokens : null;
            const outputTokens = typeof answered?.usage?.outputTokens === "number" ? answered.usage.outputTokens : null;
            // Uso desconhecido: só o custo que o Gateway informou; sem ele, custo desconhecido (`null`), nunca zero.
            const costUsd = inputTokens === null ? (input.provider === "vercel-gateway" ? (vercelGatewayStepCost(answered?.providerMetadata)?.costUsd ?? null) : null) : costOf(inputTokens, answered?.providerMetadata);
            const apiKeyId = prepared.currentKeyId();
            const model = answered?.response?.modelId || input.model;
            await recordDecisionUsage({ dedupKey: `decision:${randomUUID()}`, provider: input.provider, feature: input.tracking.feature, subject: input.tracking.subject, model, inputTokens, outputTokens, costUsd, apiKeyId });
            return { model, answers: {}, refused: Object.keys(input.questions), usage: { inputTokens, outputTokens }, costUsd, apiKeyId };
        }
        throw new AiProviderError(decisionErrorMessage(error, label, gatewayMessage));
    }
}
