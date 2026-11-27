import { ccAlphaStatusMessage, ccFormatMessage } from './chunk-P4LDQBT3.js';
import { CC_REQUEST_TIMEOUT_MS } from './chunk-24AHAB77.js';
import { failedFields, ccWhoamiSchema, ccCreditsSchema, ccSubscriptionSchema, ccSummarySchema } from './chunk-TNCEY5NH.js';
import { COMMAND_CODE_ALPHA_URL, COMMAND_CODE_USER_AGENT } from './chunk-7WOC3CLC.js';
import { debugFetch, integrationDebug } from './chunk-F4GPHRGW.js';

// src/integrations/ia/features/command-code-usage/server/api.ts
var LABEL = "Command Code (uso)";
var CommandCodeAlphaError = class extends Error {
  constructor(message, status, unavailable) {
    super(message);
    this.status = status;
    this.unavailable = unavailable;
    this.name = "CommandCodeAlphaError";
  }
  status;
  unavailable;
};
async function alphaGet(apiKey, path, schema, signal) {
  const timeout = AbortSignal.timeout(CC_REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await debugFetch(integrationDebug("ai_command_code"), LABEL, `${COMMAND_CODE_ALPHA_URL}${path}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json", "User-Agent": COMMAND_CODE_USER_AGENT },
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new CommandCodeAlphaError(`N\xE3o foi poss\xEDvel conectar \xE0 API de uso do Command Code: ${error instanceof Error ? error.message : String(error)}`, null, false);
  }
  const endpoint = path.split("?")[0];
  if (!res.ok) {
    await res.body?.cancel().catch(() => void 0);
    const { message, unavailable } = ccAlphaStatusMessage(res.status);
    throw new CommandCodeAlphaError(message, res.status, unavailable);
  }
  let body;
  try {
    body = await res.json();
  } catch {
    throw new CommandCodeAlphaError(ccFormatMessage(endpoint, []), res.status, true);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new CommandCodeAlphaError(ccFormatMessage(endpoint, failedFields(parsed.error)), res.status, true);
  return parsed.data;
}
var withOrg = (path, orgId, extra = {}) => {
  const params = new URLSearchParams({ ...orgId ? { orgId } : {}, ...extra });
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};
function fetchCcWhoami(apiKey, signal) {
  return alphaGet(apiKey, "/whoami", ccWhoamiSchema, signal);
}
function fetchCcCredits(apiKey, orgId, signal) {
  return alphaGet(apiKey, withOrg("/billing/credits", orgId), ccCreditsSchema, signal);
}
function fetchCcSubscription(apiKey, orgId, signal) {
  return alphaGet(apiKey, withOrg("/billing/subscriptions", orgId), ccSubscriptionSchema, signal);
}
function fetchCcSummary(apiKey, orgId, sinceMs, signal) {
  return alphaGet(apiKey, withOrg("/usage/summary", orgId, { since: new Date(sinceMs).toISOString() }), ccSummarySchema, signal);
}

export { CommandCodeAlphaError, fetchCcCredits, fetchCcSubscription, fetchCcSummary, fetchCcWhoami };
