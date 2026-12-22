import { debugFetch, integrationDebug } from "../../../server/debug.js";
import { AiProviderError } from "./errors.js";
import { AiKeysExhaustedError, fetchWithKeyFailover } from "./api-keys.js";
import { recordJevUsage } from "./record-jev-usage.js";
import { JEV_DECISION_CAPABILITIES } from "./decision-models.js";
/**
 * JEV (TypeSafe) — SOMENTE servidor.
 *
 * O JEV é um modelo "System One" de **decisão estruturada**: a API `POST /v1/systemone` recebe um
 * estado (`state`) e perguntas tipadas (`questions`) e devolve respostas estruturadas (`answers`),
 * sem geração de texto. Cada avaliação registra tokens e custo uma única vez, no servidor.
 */
export const JEV_API_URL = "https://api.typesafe.ai/v1";
const LABEL = "JEV";
const thousands = (tokens) => `${tokens / 1000} mil`;
const CONTEXT_EXCEEDED = `A entrada passa do limite do JEV: ${thousands(JEV_DECISION_CAPABILITIES.maxInputTokens)} tokens por requisição e ${thousands(JEV_DECISION_CAPABILITIES.maxQuestionTokens)} para o estado com uma pergunta`;
export function toJevModel(raw) {
    return {
        id: raw.name,
        name: raw.name,
        // O JEV não expõe variantes por modelo.
        variants: [],
        group: null,
        contextWindow: JEV_DECISION_CAPABILITIES.maxQuestionTokens,
        free: false,
        // O JEV só tem modelos de decisão (OPE-268).
        modality: "decision",
        decision: { ...JEV_DECISION_CAPABILITIES, questionTypes: [...JEV_DECISION_CAPABILITIES.questionTypes] },
    };
}
/**
 * Modelos e aliases aceitos no campo `model` (`jev-latest`, `jev-preview`, ...). As chaves em uso giram e
 * trocam em falha (OPE-179); `key` confere só aquela chave.
 */
export async function listJevModels(signal, key) {
    let res;
    try {
        const call = (attempt) => debugFetch(integrationDebug("ai_jev"), LABEL, `${JEV_API_URL}/models`, {
            headers: { Authorization: `Bearer ${attempt.apiKey}`, Accept: "application/json" },
            cache: "no-store",
            signal,
        });
        res = (await fetchWithKeyFailover("ai_jev", LABEL, call, { keys: key ? [key] : undefined })).response;
    }
    catch (error) {
        if (error instanceof AiProviderError)
            throw error;
        throw new AiProviderError(`Não foi possível conectar ao JEV: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (res.status === 401 || res.status === 403)
        throw new AiProviderError(`O JEV recusou a API key (HTTP ${res.status})`);
    if (!res.ok)
        throw new AiProviderError(`O JEV respondeu HTTP ${res.status}`);
    const body = (await res.json());
    return (body.models ?? []).map(toJevModel);
}
/**
 * Envia `state` + `questions` tipadas e devolve as respostas (`answers`). SOMENTE servidor; nunca
 * gera texto. Erros viram `AiProviderError` com mensagem acionável em pt-BR.
 */
export async function askJevSystemOne(input) {
    const startedAt = Date.now();
    let body;
    let failure = null;
    let apiKeyId = null;
    try {
        let res;
        try {
            // Rodízio por chamada (OPE-179): a chave que respondeu recebe o registro de uso.
            const result = await fetchWithKeyFailover("ai_jev", LABEL, (key) => {
                apiKeyId = key.id;
                return debugFetch(integrationDebug("ai_jev"), LABEL, `${JEV_API_URL}/systemone`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${key.apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({ model: input.model, state: input.state, questions: input.questions }),
                    cache: "no-store",
                    signal: input.signal,
                });
            });
            res = result.response;
            apiKeyId = result.key.id;
        }
        catch (error) {
            if (error instanceof AiKeysExhaustedError)
                apiKeyId = error.lastKeyId;
            if (error instanceof AiProviderError)
                throw error;
            throw new AiProviderError(`Não foi possível conectar ao JEV: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (res.status === 401 || res.status === 403)
            throw new AiProviderError(`O JEV recusou a API key (HTTP ${res.status})`);
        // Só o código do erro é lido: o corpo pode trazer trechos do estado enviado e nunca vai para a mensagem.
        if (res.status === 400 && (await res.text().catch(() => "")).includes("max_tokens_exceeded"))
            throw new AiProviderError(CONTEXT_EXCEEDED);
        if (res.status === 400 || res.status === 422)
            throw new AiProviderError(`O JEV recusou a requisição (HTTP ${res.status}): confira o modelo e as perguntas`);
        if (!res.ok)
            throw new AiProviderError(`O JEV respondeu HTTP ${res.status}`);
        body = (await res.json());
        if (!body?.answers)
            throw new AiProviderError("O JEV não devolveu respostas");
        return { ...body, apiKeyId };
    }
    catch (error) {
        failure = error instanceof Error ? error.message : String(error);
        throw error;
    }
    finally {
        await recordJevUsage({
            ...input.tracking,
            model: body?.model || input.model,
            ok: failure === null,
            error: failure,
            durationMs: Date.now() - startedAt,
            usage: body?.usage,
            apiKeyId,
        });
    }
}
