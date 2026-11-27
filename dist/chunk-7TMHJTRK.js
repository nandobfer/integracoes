import { CC_REQUEST_TIMEOUT_MS, ccAlphaStatusMessage, ccFormatMessage } from './chunk-64JAD5RL.js';
import { COMMAND_CODE_ALPHA_URL, COMMAND_CODE_USER_AGENT } from './chunk-BNFIYF3U.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { z } from 'zod';

var unwrap = (value) => value && typeof value === "object" && !Array.isArray(value) && "data" in value && value.data && typeof value.data === "object" ? value.data : value;
function toIsoInstant(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return new Date(value < 1e12 ? value * 1e3 : value).toISOString();
  if (typeof value === "string" && value.trim()) {
    if (/^\d+$/.test(value.trim())) return toIsoInstant(Number(value.trim()));
    const ms = Date.parse(value);
    return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;
  }
  return null;
}
var instant = z.unknown().transform(toIsoInstant);
var amount = z.number().finite();
var ccWhoamiSchema = z.preprocess(
  unwrap,
  z.object({
    user: z.object({ id: z.union([z.string(), z.number()]).transform(String) }).nullish(),
    org: z.object({ id: z.union([z.string(), z.number()]).transform(String) }).nullish()
  })
);
var windowSchema = z.object({ used: amount, cap: amount, resetAt: instant.optional() });
var ccCreditsSchema = z.preprocess(
  unwrap,
  z.object({
    credits: z.object({
      monthlyCredits: amount,
      purchasedCredits: amount.nullish(),
      freeCredits: amount.nullish()
    }),
    windowLimits: z.object({
      limited: z.boolean().nullish(),
      fiveHour: windowSchema.nullish(),
      weekly: windowSchema.nullish()
    }).nullish()
  })
);
var ccSubscriptionSchema = z.preprocess(
  unwrap,
  z.object({
    planId: z.string().nullish(),
    status: z.string().nullish(),
    currentPeriodStart: instant,
    currentPeriodEnd: instant
  })
);
var ccSummarySchema = z.preprocess(
  unwrap,
  z.object({
    totalCost: amount,
    totalCount: amount.nullish(),
    totalMonthlyCredits: amount.nullish()
  })
);
function failedFields(error) {
  return [...new Set(error.issues.map((issue) => issue.path.join(".") || "(raiz)"))].slice(0, 5);
}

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
