import { loadFxRates, requestFxBackfill } from '../../../../../../chunk-3Z4XG7U6.js';
import '../../../../../../chunk-562PAVFG.js';
import { hasSubscriptionApi } from '../../../../../../chunk-TJ4CPUSJ.js';
import '../../../../../../chunk-GSQENDXZ.js';
import { AiSubscriptionDay } from '../../../../../../chunk-2EQCHWLC.js';
import { creditsStartOf, autoExhaustionAt } from '../../../../../../chunk-LDRORQ4E.js';
import { brasiliaDateKey, utcDateKey } from '../../../../../../chunk-AS4KNQIQ.js';
import { billingOf } from '../../../../../../chunk-XAXA7BD6.js';
import '../../../../../../chunk-2523TAMZ.js';
import { AiConsumption } from '../../../../../../chunk-72QF4BMD.js';
import { getAiProvider } from '../../../../../../chunk-JUPN2MWD.js';
import { dbConnect, loggerFor } from '../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../chunk-F4GPHRGW.js';
import '../../../../../../chunk-62TZ7HHC.js';
import '../../../../../../chunk-3I6XUUYS.js';
import '../../../../../../chunk-OACSSSDB.js';
import '../../../../../../chunk-UWQZKCPX.js';
import '../../../../../../chunk-UXG6YCBH.js';
import { loadStoredIntegration } from '../../../../../../chunk-WN4Q32RQ.js';
import '../../../../../../chunk-2TOXMUPB.js';
import '../../../../../../chunk-MIQ6VNEW.js';

// src/integrations/ia/features/ai-billing/server/billing-context.ts
var log = () => loggerFor({ feature: "ai-billing", source: "context" });
var SUBSCRIPTION_REFRESH_MS = 10 * 6e4;
var lastSubscriptionRefresh = 0;
function requestSubscriptionRefresh() {
  if (Date.now() - lastSubscriptionRefresh < SUBSCRIPTION_REFRESH_MS) return;
  lastSubscriptionRefresh = Date.now();
  void import('./subscription-days.js').then(({ runSubscriptionDaysRoutine }) => runSubscriptionDaysRoutine()).catch((error) => log().warn({ err: error instanceof Error ? error.message : String(error) }, "[ai-billing] leitura das assinaturas em segundo plano falhou"));
}
function resetBillingContextForTests() {
  lastSubscriptionRefresh = 0;
}
async function loadKeys(providers) {
  const keys = /* @__PURE__ */ new Map();
  for (const provider of providers) {
    let integrationId;
    try {
      integrationId = getAiProvider(provider).integrationId;
    } catch {
      continue;
    }
    const stored = await loadStoredIntegration(integrationId);
    for (const item of stored?.apiKeys ?? []) keys.set(item.id, { keyId: item.id, name: item.name, provider, billing: billingOf(item.billing) });
  }
  return keys;
}
var dayKey = (keyId, date) => `${keyId}|${date}`;
async function buildBillingLookup(steps) {
  await dbConnect();
  const providers = [...new Set(steps.map((step) => step.provider))];
  const keys = await loadKeys(providers);
  const used = [...new Set(steps.map((step) => step.apiKeyId).filter((id) => Boolean(id)))].map((id) => keys.get(id)).filter((key) => Boolean(key));
  const brDates = steps.map((step) => brasiliaDateKey(step.at));
  for (const key of used) if (key.billing.mode === "credits" && key.billing.paidCurrency === "BRL") brDates.push(creditsStartOf(key.billing) ?? brDates[0] ?? "");
  const fxDates = brDates.filter(Boolean).sort();
  const fx = fxDates.length ? await loadFxRates(fxDates[0], fxDates[fxDates.length - 1]) : { rates: /* @__PURE__ */ new Map(), missing: [] };
  const neededMissing = fx.missing.filter((date) => fxDates.includes(date));
  if (neededMissing.length) requestFxBackfill(neededMissing);
  const subscriptionKeys = used.filter((key) => key.billing.mode === "subscription");
  const utcDates = [...new Set(steps.map((step) => utcDateKey(step.at)))];
  const apiTotals = /* @__PURE__ */ new Map();
  const routineTotals = /* @__PURE__ */ new Map();
  const apiKeys = subscriptionKeys.filter((key) => hasSubscriptionApi(key.provider));
  if (apiKeys.length && utcDates.length) {
    const docs = await AiSubscriptionDay.find({ keyIds: { $in: apiKeys.map((key) => key.keyId) }, date: { $in: utcDates } }).lean();
    for (const doc of docs) for (const keyId of doc.keyIds) apiTotals.set(dayKey(keyId, doc.date), doc.total);
    const missing = steps.some((step) => step.apiKeyId && apiKeys.some((key) => key.keyId === step.apiKeyId) && !apiTotals.has(dayKey(step.apiKeyId, utcDateKey(step.at))));
    if (missing) requestSubscriptionRefresh();
  }
  const plainKeys = subscriptionKeys.filter((key) => !hasSubscriptionApi(key.provider));
  if (plainKeys.length && utcDates.length) {
    const sorted = [...utcDates].sort();
    const rows = await AiConsumption.aggregate([
      { $match: { apiKeyId: { $in: plainKeys.map((key) => key.keyId) }, createdAt: { $gte: /* @__PURE__ */ new Date(`${sorted[0]}T00:00:00Z`), $lt: new Date(Date.parse(`${sorted[sorted.length - 1]}T00:00:00Z`) + 864e5) }, "listCost.usd": { $ne: null } } },
      { $group: { _id: { key: "$apiKeyId", date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } } }, total: { $sum: "$listCost.usd" } } }
    ]);
    for (const row of rows) routineTotals.set(dayKey(row._id.key, row._id.date), row.total);
  }
  const exhausted = /* @__PURE__ */ new Map();
  for (const key of used) {
    if (key.billing.mode !== "credits") continue;
    const start = creditsStartOf(key.billing);
    const rows = await AiConsumption.find({ apiKeyId: key.keyId, ...start ? { createdAt: { $gte: /* @__PURE__ */ new Date(`${start}T03:00:00Z`) } } : {}, "listCost.usd": { $ne: null } }).select({ createdAt: 1, "listCost.usd": 1 }).sort({ createdAt: 1 }).lean();
    exhausted.set(key.keyId, autoExhaustionAt(rows.map((row) => ({ at: new Date(row.createdAt), listUsd: row.listCost.usd })), key.billing.faceValueUsd));
  }
  return {
    key: (keyId) => keys.get(keyId) ?? null,
    fx: (date) => fx.rates.get(date) ?? null,
    subscriptionDay: (provider, keyId, date) => hasSubscriptionApi(provider) ? { kind: "api", total: apiTotals.get(dayKey(keyId, date)) ?? null } : { kind: "routine", total: routineTotals.get(dayKey(keyId, date)) ?? 0 },
    creditsExhaustedAt: (keyId) => exhausted.get(keyId) ?? null
  };
}

export { buildBillingLookup, resetBillingContextForTests };
