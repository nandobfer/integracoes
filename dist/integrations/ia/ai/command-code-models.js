import { COMMAND_CODE_API_URL } from "./endpoints.js";
import { isAiSdkReasoningLevel } from "./reasoning-levels.js";
/**
 * Catálogo do Command Code (módulo PURO, OPE-190): une `GET /provider/v1/models` (rotas por modelo) e
 * `GET /provider/v1/models?view=client` (esforços, tipos de entrada, preços e grupo), ambos públicos, e decide por
 * qual API (e SDK) cada modelo é chamado. A base é sempre a constante oficial: a chave nunca vai a outro host.
 */
/** APIs do Provider API, na ordem de preferência quando um modelo oferece mais de uma. */
export const COMMAND_CODE_APIS = ["chat-completions", "responses", "messages"];
/** Caminho que o catálogo usa em `supported_endpoints` para cada API. */
const ENDPOINT_PATHS = {
    "chat-completions": "/chat/completions",
    responses: "/responses",
    messages: "/messages",
};
const finite = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const text = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);
const strings = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : null);
/** Une as duas listas pelo id (a de rotas manda; um modelo só da visão de cliente entra sem rotas). */
export function joinCommandCodeCatalog(routing, client) {
    const byId = new Map();
    for (const item of client)
        if (typeof item?.id === "string")
            byId.set(item.id, item);
    const ids = new Set();
    const result = [];
    const push = (id, route) => {
        if (ids.has(id))
            return;
        ids.add(id);
        const info = byId.get(id);
        result.push({
            id,
            name: text(info?.display?.label) ?? text(route?.name) ?? text(info?.name),
            contextLength: finite(route?.context_length) ?? finite(info?.context_length),
            endpoints: strings(route?.supported_endpoints),
            group: text(info?.display?.group),
            inputModalities: strings(info?.inputModalities),
            reasoningEfforts: strings(info?.reasoningEfforts) ?? [],
            inputCost: finite(info?.pricing?.inputCost),
            outputCost: finite(info?.pricing?.outputCost),
            pricing: info?.pricing && typeof info.pricing === "object" ? info.pricing : null,
        });
    };
    for (const item of routing)
        if (typeof item?.id === "string")
            push(item.id, item);
    for (const item of client)
        if (typeof item?.id === "string")
            push(item.id, undefined);
    return result;
}
/** APIs que o modelo atende, pela lista do catálogo; sem a lista, o prefixo do id decide (`claude-` → Messages). */
function apisOf(raw) {
    if (raw?.endpoints)
        return COMMAND_CODE_APIS.filter((api) => raw.endpoints.includes(ENDPOINT_PATHS[api]));
    if (raw && /^claude-/i.test(raw.id))
        return ["messages"];
    return ["chat-completions"];
}
/** API de um modelo (Chat Completions sem catálogo). A base é sempre a oficial. */
export function commandCodeRoute(raw) {
    return { api: apisOf(raw)[0] ?? "chat-completions", baseURL: COMMAND_CODE_API_URL };
}
/** Utilizável pelo Opex: atende alguma das três APIs de texto (o `typesafe/jev`, só em `/systemone`, sai). */
export function isUsableCommandCodeModel(raw) {
    return apisOf(raw).length > 0;
}
export function toCommandCodeModel(raw) {
    return {
        id: raw.id,
        name: raw.name ?? raw.id,
        variants: [...new Set(raw.reasoningEfforts.filter(isAiSdkReasoningLevel))],
        group: raw.group,
        contextWindow: raw.contextLength,
        free: raw.inputCost === 0 && raw.outputCost === 0,
        inputModalities: raw.inputModalities ?? ["text"],
    };
}
export function toCommandCodeModels(list) {
    return list.filter(isUsableCommandCodeModel).map(toCommandCodeModel).sort((a, b) => a.id.localeCompare(b.id));
}
