import { loadCcDays, mapLimit } from '../../../../../../chunk-7KLRPEHE.js';
import { CommandCodeAlphaError, fetchCcWhoami, fetchCcCredits, fetchCcSubscription, fetchCcSummary } from '../../../../../../chunk-LFXWCYW4.js';
import { sumCcMeters, groupCcAccounts, hasCcWindows, ccReferenceIndex, ccExtraCredits, combineCcDays, ccMonthPool, ccAccountKey } from '../../../../../../chunk-P4LDQBT3.js';
import { cycleDayKeys, utcDateKey, dayStartMs, DAY_MS, meterRatio, cycleForecast, meterPercent, buildCycleChart } from '../../../../../../chunk-USHO2C2J.js';
import '../../../../../../chunk-4MWILBR4.js';
import { CC_READ_CONCURRENCY, COMMAND_CODE_USAGE_UPDATED_EVENT, CC_MIN_REFRESH_MS, CC_READ_CACHE_MS } from '../../../../../../chunk-24AHAB77.js';
import '../../../../../../chunk-TNCEY5NH.js';
import { USAGE_KEY_ALL, API_KEY_ID_PATTERN } from '../../../../../../chunk-22T3X5KR.js';
import '../../../../../../chunk-7WOC3CLC.js';
import { getAiProviderKeyPool, getPrimaryAiProviderKey, getAiProviderKeyById } from '../../../../../../chunk-PELDLOKP.js';
import '../../../../../../chunk-QIZNLTZK.js';
import '../../../../../../chunk-FH4HXNFN.js';
import '../../../../../../chunk-YQHT55KH.js';
import { publishAppEvent, loggerFor } from '../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../chunk-F4GPHRGW.js';
import '../../../../../../chunk-62TZ7HHC.js';
import '../../../../../../chunk-3I6XUUYS.js';
import '../../../../../../chunk-OACSSSDB.js';
import '../../../../../../chunk-UWQZKCPX.js';
import '../../../../../../chunk-UXG6YCBH.js';
import '../../../../../../chunk-WN4Q32RQ.js';
import '../../../../../../chunk-2TOXMUPB.js';
import '../../../../../../chunk-MIQ6VNEW.js';

// src/integrations/ia/features/command-code-usage/server/usage.ts
var log = () => loggerFor({ feature: "command-code-usage", source: "command-code" });
var globalStore = globalThis;
var store = () => globalStore.__commandCodeUsage ??= { reads: /* @__PURE__ */ new Map(), hash: /* @__PURE__ */ new Map() };
function resetCcUsageCacheForTests() {
  globalStore.__commandCodeUsage = void 0;
}
var blank = (state, message, keyName = null) => ({
  state,
  message,
  checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
  keyName,
  scope: null,
  planId: null,
  cycle: null,
  meters: [],
  monthPercent: null,
  limitReached: false,
  forecast: null,
  usageValueUsd: null,
  usageValuePartial: false,
  extraCreditsUsd: null,
  noWindows: false,
  chart: null,
  chartMessage: null
});
async function resolveKeys(filter) {
  if (!filter || filter === USAGE_KEY_ALL) {
    const [keys, primary] = await Promise.all([getAiProviderKeyPool("ai_command_code"), getPrimaryAiProviderKey("ai_command_code")]);
    return keys.length ? { mode: "all", keys, primaryId: primary?.id ?? null } : { dto: blank("unconfigured", "Cadastre e coloque em uso uma chave do Command Code para ver o consumo da assinatura.") };
  }
  if (API_KEY_ID_PATTERN.test(filter)) {
    const key = await getAiProviderKeyById("ai_command_code", filter);
    return key ? { mode: "key", keys: [key], primaryId: key.id } : { dto: blank("no-key", "A chave selecionada n\xE3o existe mais no chaveiro do Command Code.") };
  }
  return { dto: blank("no-key", "Este filtro de chave n\xE3o aponta para uma assinatura: escolha \u201CTodas as chaves\u201D ou uma chave do chaveiro.") };
}
async function fetchAccount(apiKey) {
  const whoami = await fetchCcWhoami(apiKey);
  const orgId = whoami.org?.id ?? null;
  const [credits, subscription] = await Promise.all([
    fetchCcCredits(apiKey, orgId),
    // Sem assinatura (pago por uso) ou endpoint indisponível: segue sem ciclo; chave recusada continua falha.
    fetchCcSubscription(apiKey, orgId).catch((error) => {
      if (error instanceof CommandCodeAlphaError && !error.unavailable && error.status !== 404) throw error;
      return null;
    })
  ]);
  const startMs = subscription?.currentPeriodStart ? Date.parse(subscription.currentPeriodStart) : null;
  const summary = startMs !== null ? await fetchCcSummary(apiKey, orgId, startMs).catch((error) => {
    log().warn({ err: error instanceof Error ? error.message : String(error) }, "[command-code] totais do ciclo indispon\xEDveis");
    return null;
  }) : null;
  return { account: ccAccountKey(whoami), orgId, credits, subscription, cycleUsed: summary?.totalMonthlyCredits ?? null, cycleCost: summary?.totalCost ?? null };
}
function monthOf(read) {
  return ccMonthPool(read.cycleUsed, read.credits.credits.monthlyCredits);
}
function readHash(read) {
  const meters = sumCcMeters([{ credits: read.credits, month: monthOf(read) }]);
  return meters.map((meter) => `${meter.id}:${meter.percent}:${meter.resetsAt ?? ""}`).join("|");
}
async function readKey(key, { force, nowMs }) {
  const state = store();
  const hit = state.reads.get(key.id);
  if (hit && nowMs - hit.at < (force ? CC_MIN_REFRESH_MS : CC_READ_CACHE_MS)) return { key, ...hit, fetched: false, changed: false };
  const entry = { at: nowMs, read: await fetchAccount(key.apiKey) };
  state.reads.set(key.id, entry);
  const hash = readHash(entry.read);
  const changed = state.hash.get(key.id) !== hash;
  if (changed) state.hash.set(key.id, hash);
  return { key, ...entry, fetched: true, changed };
}
async function readKeys(keys, options) {
  const results = await mapLimit(keys, CC_READ_CONCURRENCY, async (key) => {
    try {
      return await readKey(key, options);
    } catch (error) {
      log().warn({ keyId: key.id, status: error instanceof CommandCodeAlphaError ? error.status : null, err: error instanceof Error ? error.message : String(error) }, "[command-code] uso da conta indispon\xEDvel");
      return { key, error: error instanceof CommandCodeAlphaError ? error : new CommandCodeAlphaError("N\xE3o foi poss\xEDvel ler o uso do Command Code.", null, false) };
    }
  });
  const changed = results.filter((item) => "read" in item && item.changed);
  if (changed.length) await publishAppEvent(COMMAND_CODE_USAGE_UPDATED_EVENT, { checkedAt: new Date(Math.max(...changed.map((item) => item.at))).toISOString() }).catch(() => void 0);
  return results;
}
var round1 = (value) => value === null ? null : Math.round(value * 10) / 10;
var round2 = (value) => Math.round(value * 100) / 100;
async function buildUsage(query, { force }) {
  const resolved = await resolveKeys(query.apiKey);
  if ("dto" in resolved) return resolved.dto;
  const { mode, keys, primaryId } = resolved;
  const nowMs = Date.now();
  const results = await readKeys(keys, { force, nowMs });
  const ok = results.filter((item) => "read" in item);
  const errors = results.flatMap((item) => "error" in item ? [item] : []);
  const failed = errors.map((item) => ({ name: item.key.name, message: item.error.message }));
  if (!ok.length) {
    const first = errors[0]?.error;
    return blank(first?.unavailable ? "unavailable" : "error", first?.message ?? "N\xE3o foi poss\xEDvel ler o uso do Command Code.", keys.length === 1 ? keys[0].name : null);
  }
  const accounts = groupCcAccounts(ok.map((item) => ({ ...item, account: item.read.account }))).map((group) => {
    const latest = group.reduce((best, item) => item.at > best.at ? item : best);
    return {
      keys: group.map((item) => item.key),
      read: latest.read,
      at: Math.min(...group.map((item) => item.at)),
      reread: force && group.some((item) => item.fetched),
      primary: group.some((item) => item.key.id === primaryId),
      name: group[0].key.name
    };
  });
  const meters = sumCcMeters(accounts.map((account) => ({ credits: account.read.credits, month: monthOf(account.read) })));
  const noWindows = accounts.every((account) => !hasCcWindows(account.read.credits)) && !meters.some((meter) => meter.id === "month");
  const costs = accounts.map((account) => account.read.cycleCost);
  const knownCosts = costs.filter((cost) => cost !== null);
  const usageValueUsd = knownCosts.length ? round2(knownCosts.reduce((total, cost) => total + cost, 0)) : null;
  const plans = [...new Set(accounts.map((account) => account.read.subscription?.planId).filter((plan) => Boolean(plan)))];
  const cycled = accounts.flatMap((account) => {
    const sub = account.read.subscription;
    const month = monthOf(account.read);
    if (!sub?.currentPeriodStart || !sub.currentPeriodEnd || !month) return [];
    return [{ account, month, startMs: Date.parse(sub.currentPeriodStart), endMs: Date.parse(sub.currentPeriodEnd) }];
  });
  const withCycle = accounts.find((account) => account.read.subscription?.currentPeriodStart && account.read.subscription.currentPeriodEnd);
  const reference = cycled.length ? cycled[ccReferenceIndex(cycled.map((item) => ({ endMs: item.endMs, pool: item.month.pool, primary: item.account.primary, name: item.account.name })))] : null;
  const scope = {
    mode,
    keys: accounts.flatMap((account, index) => account.keys.map((key) => ({ name: key.name, account: index }))),
    accounts: accounts.length,
    failed,
    cycleKeyName: cycled.length > 1 && reference ? reference.account.name : null,
    cyclesDiffer: Boolean(reference) && cycled.some((item) => item.startMs !== reference.startMs || item.endMs !== reference.endMs)
  };
  const okKeys = ok.map((item) => item.key);
  const base = {
    ...blank("ok", ""),
    message: null,
    checkedAt: new Date(Math.min(...accounts.map((account) => account.at))).toISOString(),
    keyName: mode === "key" || okKeys.length === 1 ? okKeys[0].name : null,
    scope,
    planId: plans.length === 1 ? plans[0] : null,
    cycle: withCycle ? { startsAt: withCycle.read.subscription.currentPeriodStart, endsAt: withCycle.read.subscription.currentPeriodEnd } : null,
    meters,
    usageValueUsd,
    usageValuePartial: usageValueUsd !== null && knownCosts.length < costs.length,
    extraCreditsUsd: ccExtraCredits(accounts.map((account) => account.read.credits)),
    noWindows
  };
  if (!reference) {
    const chartMessage = noWindows ? "Plano sem janelas de uso: n\xE3o h\xE1 teto mensal para o gr\xE1fico. O saldo e o valor de uso aparecem acima." : "A API da CLI n\xE3o informou o ciclo ou o uso do pool mensal: o mensal e o gr\xE1fico ficaram indispon\xEDveis.";
    return { ...base, chartMessage };
  }
  const { startMs, endMs } = reference;
  const totalPool = cycled.reduce((total, item) => total + item.month.pool, 0);
  const sameCycle = !scope.cyclesDiffer;
  const series = await Promise.all(
    cycled.map(
      (item) => loadCcDays({ apiKey: item.account.keys[0].apiKey, keyId: item.account.keys[0].id, orgId: item.account.read.orgId, cycleStartMs: startMs, nowMs, forceToday: item.account.reread }).catch(() => null)
    )
  );
  const dates = cycleDayKeys({ startMs, endMs, current: true }, nowMs);
  const days = combineCcDays(
    series.map((item, index) => ({ days: item, pool: cycled[index].month.pool })),
    dates,
    startMs
  );
  const usedInReference = sameCycle ? cycled.reduce((total, item) => total + item.month.used, 0) : (
    // Ciclos diferentes: o usado desde o início da referência é a soma dos dias da série (sem dados contam 0).
    dates.reduce((total, date) => {
      const day = days.get(date);
      if (day?.percent == null) return total;
      const share = date === utcDateKey(startMs) ? (dayStartMs(date) + DAY_MS - startMs) / DAY_MS : 1;
      return total + day.percent * share * totalPool / 100;
    }, 0)
  );
  const monthRatio = meterRatio(usedInReference, totalPool);
  const forecast = cycleForecast({ startMs, endMs, nowMs, percent: monthRatio });
  const filterEnd = query.to ? Date.parse(query.to) : nowMs;
  const dto = {
    ...base,
    cycle: { startsAt: new Date(startMs).toISOString(), endsAt: new Date(endMs).toISOString() },
    monthPercent: meterPercent(monthRatio, 100),
    limitReached: forecast.limitReached,
    forecast: {
      dailyAverage: round1(forecast.dailyAverage),
      projectedPercent: round1(forecast.projectedPercent),
      crossesAt: forecast.crossesAtMs === null ? null : new Date(forecast.crossesAtMs).toISOString()
    }
  };
  if (filterEnd < startMs) return { ...dto, chartMessage: "Ciclos anteriores n\xE3o s\xE3o leg\xEDveis: o Command Code s\xF3 informa o saldo do ciclo atual." };
  if (!series.some(Boolean)) return { ...dto, chartMessage: "N\xE3o foi poss\xEDvel ler os totais di\xE1rios do Command Code: o gr\xE1fico ficou indispon\xEDvel." };
  return { ...dto, chart: buildCycleChart({ cycle: { startMs, endMs, current: true }, nowMs, days, monthRatio, forecast, historyFrom: utcDateKey(startMs) }) };
}
function getCommandCodeUsage(query = {}) {
  return buildUsage(query, { force: false });
}
function refreshCommandCodeUsage(query = {}) {
  return buildUsage(query, { force: true });
}
async function runCommandCodeUsageRefresh() {
  const keys = await getAiProviderKeyPool("ai_command_code");
  if (!keys.length) return "Sem chave do Command Code em uso";
  const results = await readKeys(keys, { force: true, nowMs: Date.now() });
  return results.map((item) => {
    const text = "read" in item ? sumCcMeters([{ credits: item.read.credits, month: monthOf(item.read) }]).map((meter) => `${meter.label} ${meter.percent.toLocaleString("pt-BR")}%`).join(" \xB7 ") || "sem janelas de uso" : item.error.message;
    return keys.length === 1 ? text : `${item.key.name}: ${text}`;
  }).join(" | ");
}

export { getCommandCodeUsage, refreshCommandCodeUsage, resetCcUsageCacheForTests, runCommandCodeUsageRefresh };
