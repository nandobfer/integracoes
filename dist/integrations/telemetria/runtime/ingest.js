import { TELEMETRY_SERVER_LIMITS as LIMITS } from "../protocol.js";
/** Barreiras do lote antes da validação do conteúdo. */
export const TELEMETRY_REJECTIONS = ["unauthorized", "origin", "rate", "type", "size", "schema"];
export const REJECTION_STATUS = { unauthorized: 401, origin: 403, rate: 429, type: 415, size: 413, schema: 400 };
/** Origem igual à do app. O navegador sempre envia `Origin` em POST; sem ele, o lote não veio de uma página. */
export function isSameOrigin(request) {
    const site = request.headers.get("sec-fetch-site");
    if (site !== null && site !== "same-origin")
        return false;
    const origin = request.headers.get("origin");
    if (!origin || !URL.canParse(origin))
        return false;
    const host = request.headers.get("x-forwarded-host")?.split(",")[0].trim() || request.headers.get("host") || new URL(request.url).host;
    return new URL(origin).host === host;
}
/** Lê o corpo sem passar do limite, mesmo sem `Content-Length`. `null` = grande demais. */
export async function readLimitedBody(request, limit = LIMITS.bodyBytes) {
    if (Number(request.headers.get("content-length") ?? 0) > limit)
        return null;
    if (!request.body)
        return "";
    const reader = request.body.getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > limit) {
            await reader.cancel().catch(() => undefined);
            return null;
        }
        chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
}
const MAX_SESSIONS = 500;
const MAX_BATCH_IDS = 1_000;
export const createIngestState = () => ({ sessions: new Map(), batchIds: new Set() });
function forgetOldest(collection, max) {
    if (collection.size > max)
        collection.delete(collection.keys().next().value);
}
/** Conta um lote da sessão; `false` acima do limite por minuto. */
export function allowBatch(state, session, now) {
    const minute = Math.floor(now / 60_000);
    const known = state.sessions.get(session);
    const entry = known?.minute === minute ? known : { minute, count: 0 };
    entry.count++;
    state.sessions.delete(session);
    state.sessions.set(session, entry);
    forgetOldest(state.sessions, MAX_SESSIONS);
    return entry.count <= LIMITS.batchesPerMinute;
}
/** `false` quando o lote já foi contado (a resposta anterior se perdeu). */
export function registerBatch(state, id) {
    if (state.batchIds.has(id))
        return false;
    state.batchIds.add(id);
    forgetOldest(state.batchIds, MAX_BATCH_IDS);
    return true;
}
