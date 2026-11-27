import { AiSubscriptionDay } from '../../../../../../chunk-2EQCHWLC.js';
import { utcDateKey } from '../../../../../../chunk-AS4KNQIQ.js';
import { AI_BILLING_UPDATED_EVENT, billingOf } from '../../../../../../chunk-XAXA7BD6.js';
import { getAiProviderKeyById } from '../../../../../../chunk-PELDLOKP.js';
import '../../../../../../chunk-QIZNLTZK.js';
import '../../../../../../chunk-FH4HXNFN.js';
import { dbConnect, publishAppEvent, loggerFor } from '../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../chunk-62TZ7HHC.js';
import '../../../../../../chunk-OACSSSDB.js';
import '../../../../../../chunk-UWQZKCPX.js';
import '../../../../../../chunk-UXG6YCBH.js';
import { loadStoredIntegration } from '../../../../../../chunk-WN4Q32RQ.js';
import '../../../../../../chunk-2TOXMUPB.js';
import '../../../../../../chunk-MIQ6VNEW.js';
import { createHash } from 'crypto';

var log = () => loggerFor({ feature: "ai-billing", source: "subscription-days" });
var errorText = (error) => error instanceof Error ? error.message : String(error);
var DAY_MS = 864e5;
var GO_LOOKBACK_DAYS = 40;
function accountIdOf(provider, signature) {
  return `${provider}:${createHash("sha256").update(signature).digest("hex").slice(0, 16)}`;
}
async function subscriptionKeys(integrationId) {
  const stored = await loadStoredIntegration(integrationId);
  const ids = (stored?.apiKeys ?? []).filter((item) => billingOf(item.billing).mode === "subscription").map((item) => item.id);
  const keys = await Promise.all(ids.map((id) => getAiProviderKeyById(integrationId, id)));
  return keys.filter((key) => key !== null);
}
async function readGoSubscriptionDays(keys, nowMs = Date.now()) {
  const [{ fetchGoStatus, fetchGoCostByDay }, { goSubscriptionSignature }] = await Promise.all([import('../../opencode-quota/server/go-api.js'), import('../../opencode-quota/go-logic.js')]);
  const groups = /* @__PURE__ */ new Map();
  for (const key of keys) {
    try {
      const signature = goSubscriptionSignature(await fetchGoStatus(key.apiKey));
      groups.set(signature, [...groups.get(signature) ?? [], key]);
    } catch (error) {
      log().warn({ keyId: key.id, err: errorText(error) }, "[ai-billing] status da assinatura do OpenCode Go indispon\xEDvel");
    }
  }
  const reads = [];
  const to = utcDateKey(new Date(nowMs));
  const from = utcDateKey(new Date(nowMs - GO_LOOKBACK_DAYS * DAY_MS));
  for (const [signature, group] of groups) {
    try {
      const byDay = await fetchGoCostByDay(group[0].apiKey, from, to);
      const days = [];
      for (let ms = Date.parse(`${from}T00:00:00Z`); ms <= Date.parse(`${to}T00:00:00Z`); ms += DAY_MS) {
        const date = utcDateKey(new Date(ms));
        days.push({ date, total: Math.round((byDay.get(date) ?? 0) / 1e4) / 1e4, partial: date === to });
      }
      reads.push({ account: accountIdOf("opencode-go", signature), keyIds: group.map((key) => key.id), unit: "usd", days });
    } catch (error) {
      log().warn({ keyId: group[0].id, err: errorText(error) }, "[ai-billing] custo por dia do OpenCode Go indispon\xEDvel");
    }
  }
  return reads;
}
async function readCommandCodeSubscriptionDays(keys, nowMs = Date.now()) {
  const [{ fetchCcWhoami, fetchCcSubscription }, { ccAccountKey }, { loadCcDays }] = await Promise.all([
    import('../../command-code-usage/server/api.js'),
    import('../../command-code-usage/logic.js'),
    import('../../command-code-usage/server/series.js')
  ]);
  const accounts = /* @__PURE__ */ new Map();
  for (const key of keys) {
    try {
      const whoami = await fetchCcWhoami(key.apiKey);
      const account = ccAccountKey(whoami) ?? `key:${key.id}`;
      const entry = accounts.get(account) ?? { keys: [], orgId: whoami.org?.id ?? null };
      entry.keys.push(key);
      accounts.set(account, entry);
    } catch (error) {
      log().warn({ keyId: key.id, err: errorText(error) }, "[ai-billing] conta do Command Code indispon\xEDvel");
    }
  }
  const reads = [];
  const today = utcDateKey(new Date(nowMs));
  for (const [account, entry] of accounts) {
    const key = entry.keys[0];
    try {
      const subscription = await fetchCcSubscription(key.apiKey, entry.orgId);
      if (!subscription?.currentPeriodStart) continue;
      const days = await loadCcDays({ apiKey: key.apiKey, keyId: key.id, orgId: entry.orgId, cycleStartMs: Date.parse(subscription.currentPeriodStart), nowMs, forceToday: true });
      const rows = [];
      for (const [date, value] of days) if (value.credits !== null) rows.push({ date, total: Math.max(0, value.credits), partial: value.partial || date === today });
      reads.push({ account: accountIdOf("command-code", account), keyIds: entry.keys.map((item) => item.id), unit: "credits", days: rows });
    } catch (error) {
      log().warn({ keyId: key.id, err: errorText(error) }, "[ai-billing] cr\xE9ditos di\xE1rios do Command Code indispon\xEDveis");
    }
  }
  return reads;
}
async function saveSubscriptionDays(provider, reads) {
  if (!reads.length) return 0;
  await dbConnect();
  const ops = reads.flatMap(
    (read) => read.days.map((day) => ({
      updateOne: {
        filter: { provider, account: read.account, date: day.date },
        update: { $set: { keyIds: read.keyIds, total: day.total, unit: read.unit, partial: day.partial, fetchedAt: /* @__PURE__ */ new Date() } },
        upsert: true
      }
    }))
  );
  if (!ops.length) return 0;
  const result = await AiSubscriptionDay.bulkWrite(ops);
  return result.upsertedCount + result.modifiedCount;
}
async function runSubscriptionDaysRoutine() {
  const parts = [];
  let changed = 0;
  for (const [provider, integrationId, read] of [
    ["opencode-go", "ai_opencode_go", readGoSubscriptionDays],
    ["command-code", "ai_command_code", readCommandCodeSubscriptionDays]
  ]) {
    const keys = await subscriptionKeys(integrationId);
    if (!keys.length) continue;
    const reads = await read(keys);
    const count = await saveSubscriptionDays(provider, reads);
    changed += count;
    parts.push(`${provider}: ${reads.length} assinatura(s), ${count} dia(s) atualizado(s)`);
  }
  if (changed > 0) await publishAppEvent(AI_BILLING_UPDATED_EVENT, { kind: "subscription-days" }).catch(() => void 0);
  return parts.length ? parts.join(" | ") : "Nenhuma chave de OpenCode Go ou Command Code com plano de assinatura";
}

export { accountIdOf, readCommandCodeSubscriptionDays, readGoSubscriptionDays, runSubscriptionDaysRoutine, saveSubscriptionDays };
