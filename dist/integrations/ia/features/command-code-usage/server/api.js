import { COMMAND_CODE_ALPHA_URL, COMMAND_CODE_USER_AGENT } from "../../../ai/endpoints.js";
import { debugFetch, integrationDebug } from "../../../../../server/debug.js";
import { CC_REQUEST_TIMEOUT_MS } from "../constants.js";
import { ccAlphaStatusMessage, ccFormatMessage } from "../logic.js";
import { ccCreditsSchema, ccSubscriptionSchema, ccSummarySchema, ccWhoamiSchema, failedFields } from "../schemas.js";
/**
 * Cliente da API da CLI do Command Code (`/alpha/*`, SOMENTE servidor, OPE-190): os mesmos endpoints que o `/usage`
 * da CLI oficial lê, com a chave do chaveiro `ai_command_code`. Não documentados: 404 ou formato novo viram
 * `unavailable` (a assinatura não é legível), nunca números inventados. O debug registra só método, URL,
 * cabeçalhos mascarados e status; o Zod descarta nome, e-mail e os campos de cobrança.
 */
const LABEL = "Command Code (uso)";
export class CommandCodeAlphaError extends Error {
    status;
    unavailable;
    constructor(message, status, 
    /** O endpoint sumiu ou mudou de formato: a assinatura não é legível pela API da CLI. */
    unavailable) {
        super(message);
        this.status = status;
        this.unavailable = unavailable;
        this.name = "CommandCodeAlphaError";
    }
}
async function alphaGet(apiKey, path, schema, signal) {
    const timeout = AbortSignal.timeout(CC_REQUEST_TIMEOUT_MS);
    let res;
    try {
        res = await debugFetch(integrationDebug("ai_command_code"), LABEL, `${COMMAND_CODE_ALPHA_URL}${path}`, {
            headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json", "User-Agent": COMMAND_CODE_USER_AGENT },
            cache: "no-store",
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
    }
    catch (error) {
        if (signal?.aborted)
            throw error;
        throw new CommandCodeAlphaError(`Não foi possível conectar à API de uso do Command Code: ${error instanceof Error ? error.message : String(error)}`, null, false);
    }
    const endpoint = path.split("?")[0];
    if (!res.ok) {
        await res.body?.cancel().catch(() => undefined);
        const { message, unavailable } = ccAlphaStatusMessage(res.status);
        throw new CommandCodeAlphaError(message, res.status, unavailable);
    }
    let body;
    try {
        body = await res.json();
    }
    catch {
        throw new CommandCodeAlphaError(ccFormatMessage(endpoint, []), res.status, true);
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success)
        throw new CommandCodeAlphaError(ccFormatMessage(endpoint, failedFields(parsed.error)), res.status, true);
    return parsed.data;
}
const withOrg = (path, orgId, extra = {}) => {
    const params = new URLSearchParams({ ...(orgId ? { orgId } : {}), ...extra });
    const query = params.toString();
    return query ? `${path}?${query}` : path;
};
export function fetchCcWhoami(apiKey, signal) {
    return alphaGet(apiKey, "/whoami", ccWhoamiSchema, signal);
}
export function fetchCcCredits(apiKey, orgId, signal) {
    return alphaGet(apiKey, withOrg("/billing/credits", orgId), ccCreditsSchema, signal);
}
export function fetchCcSubscription(apiKey, orgId, signal) {
    return alphaGet(apiKey, withOrg("/billing/subscriptions", orgId), ccSubscriptionSchema, signal);
}
/** Totais desde `sinceMs` até agora (`since` em ISO). */
export function fetchCcSummary(apiKey, orgId, sinceMs, signal) {
    return alphaGet(apiKey, withOrg("/usage/summary", orgId, { since: new Date(sinceMs).toISOString() }), ccSummarySchema, signal);
}
