import { OPENCODE_GO_BASE_URL } from "./endpoints.js";
import { AI_SDK_REASONING_LEVELS, isAiSdkReasoningLevel } from "./reasoning-levels.js";
/**
 * Catálogo do OpenCode Go (módulo PURO): converte a lista `GET /openai/v1/models` do gateway em
 * modelos do Opex e decide por qual API (e SDK) cada modelo é chamado.
 */
/** APIs do gateway, na ordem de preferência quando um modelo oferece mais de uma. */
export const OPENCODE_GO_APIS = ["chat-completions", "responses", "messages", "generate-content"];
/** Base padrão de cada API (usada quando o catálogo não informa ou informa fora do gateway). */
export const OPENCODE_GO_API_BASES = {
    "chat-completions": `${OPENCODE_GO_BASE_URL}/openai/v1`,
    responses: `${OPENCODE_GO_BASE_URL}/openai/v1`,
    messages: `${OPENCODE_GO_BASE_URL}/anthropic/v1`,
    "generate-content": `${OPENCODE_GO_BASE_URL}/google/v1beta`,
};
/** Esforços de raciocínio que a AI SDK aceita (opção `reasoning`); o Go informa quais cada modelo usa. */
export const OPENCODE_GO_REASONING_LEVELS = AI_SDK_REASONING_LEVELS;
export function isOpencodeGoReasoningLevel(value) {
    return isAiSdkReasoningLevel(value);
}
/**
 * Cota mensal de cada modelo no plano (`go.monthly_usage[plano]`): é a tabela que o medidor da assinatura
 * usa para normalizar o custo por modelo. Modelo sem cota no plano fica `null` (gratuito ou fora do plano).
 */
export function opencodeGoMonthlyAllowances(list, product) {
    const allowances = new Map();
    for (const raw of list) {
        if (typeof raw?.id !== "string")
            continue;
        const value = raw.go?.monthly_usage?.[product];
        allowances.set(raw.id, typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
    }
    return allowances;
}
/** Todos os números de uma tarifa, em qualquer profundidade. */
function pricesIn(value) {
    if (typeof value === "number")
        return [value];
    return value && typeof value === "object" ? Object.values(value).flatMap(pricesIn) : [];
}
/**
 * Custo máximo de uma chamada (US$): a maior tarifa do catálogo (faixas de contexto, escrita de cache e horário de pico) sobre
 * toda a entrada e a saída. `null` = o catálogo não informa o preço.
 */
export function opencodeGoWorstCostUsd(raw, inputTokens, outputTokens) {
    const { input, output } = raw?.cost?.text ?? {};
    if (price(input?.price) === null || price(output?.price) === null)
        return null;
    const rate = (value) => Math.max(...pricesIn([value.price, value.cache, (value.overrides ?? []).map((item) => [item.price, item.cache])]));
    const factor = Math.max(1, ...pricesIn((raw?.cost?.multipliers ?? []).map((item) => item.factor)));
    const total = ((rate(input) * inputTokens + rate(output) * outputTokens) / 1e6) * factor;
    return Number.isFinite(total) ? total : null;
}
/** API e base de um modelo. Base fora do gateway do Go é ignorada: a chave nunca vai para outro host. */
export function opencodeGoRoute(raw) {
    const api = OPENCODE_GO_APIS.find((candidate) => raw?.api?.[candidate]) ?? "chat-completions";
    const declared = raw?.api?.[api]?.base_url?.replace(/\/+$/, "");
    const baseURL = declared && declared.startsWith(`${OPENCODE_GO_BASE_URL}/`) ? declared : OPENCODE_GO_API_BASES[api];
    return { api, baseURL };
}
/** Modelo utilizável pelo Opex: de texto e numa das APIs suportadas. */
export function isUsableOpencodeGoModel(raw) {
    if (raw.type && raw.type !== "chat")
        return false;
    if (!raw.api)
        return true;
    return OPENCODE_GO_APIS.some((api) => raw.api?.[api]);
}
const price = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
export function toOpencodeGoModel(raw) {
    const efforts = raw.capabilities?.reasoning?.supported === false ? [] : (raw.capabilities?.reasoning?.effort ?? []).filter(isOpencodeGoReasoningLevel);
    const input = price(raw.cost?.text?.input?.price);
    const output = price(raw.cost?.text?.output?.price);
    const group = raw.canonical_id?.includes("/") ? raw.canonical_id.split("/")[0] : null;
    return {
        id: raw.id,
        name: raw.name || raw.id,
        variants: [...new Set(efforts)],
        group,
        contextWindow: typeof raw.limit?.context === "number" ? raw.limit.context : null,
        free: /-free$/i.test(raw.id) || (input === 0 && output === 0),
        inputModalities: raw.modalities?.input ?? ["text"],
    };
}
export function toOpencodeGoModels(list) {
    return list.filter((raw) => typeof raw?.id === "string" && isUsableOpencodeGoModel(raw)).map(toOpencodeGoModel).sort((a, b) => a.id.localeCompare(b.id));
}
