import { fetchGoCostByDay, fetchGoModelsCost, GoConsoleError, fetchGoStatus } from './chunk-VNGIYWYD.js';
import { groupGoSubscriptions, goReferenceIndex, sumGoMeters, GO_HISTORY_DAYS, goPreCycleRatio, combineGoDays, OPENCODE_GO_USAGE_UPDATED_EVENT, GO_METER_IDS, GO_METER_LABELS, GO_REQUEST_TIMEOUT_MS, goPreCycleDayKeys, GO_RECENT_DAY_CACHE_MS, GO_STATUS_CONCURRENCY, GO_SERIES_CONCURRENCY, GO_FAILED_DAY_CACHE_MS, dayPercentFromModels, GO_CLOSED_DAY_CACHE_MS, GO_MIN_REFRESH_MS, GO_STATUS_CACHE_MS } from './chunk-J2GGGCLC.js';
import { cycleFor, addDaysKey, utcDateKey, cycleDayKeys, meterRatio, cycleForecast, buildCycleChart, meterPercent, dateKeysBetween, dayFraction } from './chunk-MYRT3MRN.js';
import { USAGE_KEY_ALL, API_KEY_ID_PATTERN } from './chunk-BK6AW7DV.js';
import { opencodeGoAllowances } from './chunk-GAMK5TCA.js';
import './chunk-TLIEMDQT.js';
import './chunk-BNFIYF3U.js';
import { getAiProviderKeyPool, getPrimaryAiProviderKey, getAiProviderKeyById } from './chunk-GJFUJJ4L.js';
import './chunk-VIA2PAW3.js';
import { publishAppEvent, loggerFor } from './chunk-NH4MSVIR.js';
import './chunk-PW23QMKS.js';
import './chunk-6UWZWFFF.js';
import './chunk-FNJARSFE.js';
import './chunk-3XECGDTX.js';
import './chunk-TKNWVJ6Q.js';
import './chunk-LY27AQUQ.js';
import './chunk-W2OY6UOL.js';
import './chunk-572SWGSS.js';

// src/integrations/ia/features/opencode-quota/server/go-series.ts
var log = () => loggerFor({ feature: "opencode-quota", source: "opencode-go" });
var globalStore = globalThis;
var store = () => globalStore.__opencodeGoSeries ??= { days: /* @__PURE__ */ new Map(), cost: /* @__PURE__ */ new Map() };
function dayTtl(key, nowMs) {
  return key >= addDaysKey(utcDateKey(nowMs), -1) ? GO_RECENT_DAY_CACHE_MS : GO_CLOSED_DAY_CACHE_MS;
}
async function mapLimit(items, limit, run) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
async function loadGoDays({ apiKey, keyId, dates, allowances, nowMs, forceToday = false, signal }) {
  const cache = store().days;
  const todayKey = utcDateKey(nowMs);
  const entries = await mapLimit(dates, GO_SERIES_CONCURRENCY, async (date) => {
    const cacheKey = `${keyId}:${date}`;
    const hit = cache.get(cacheKey);
    const ttl = hit?.failed ? GO_FAILED_DAY_CACHE_MS : dayTtl(date, nowMs);
    const fresh = hit && nowMs - hit.at < ttl && !(forceToday && date === todayKey);
    if (fresh) return [date, hit.value];
    try {
      const value = dayPercentFromModels(await fetchGoModelsCost(apiKey, date, signal), allowances);
      cache.set(cacheKey, { at: nowMs, value });
      return [date, value];
    } catch (error) {
      if (signal?.aborted) throw error;
      log().warn({ date, err: error instanceof Error ? error.message : String(error) }, "[opencode-go] dia da s\xE9rie indispon\xEDvel");
      const value = { percent: null, partial: false };
      cache.set(cacheKey, { at: nowMs, value, failed: true });
      return [date, value];
    }
  });
  return new Map(entries);
}
async function loadGoCycleCost({ apiKey, keyId, startMs, nowMs, force = false, signal }) {
  const cache = store().cost;
  const cacheKey = `${keyId}:${startMs}`;
  const hit = cache.get(cacheKey);
  if (hit && !force && nowMs - hit.at < GO_RECENT_DAY_CACHE_MS) return hit.value;
  const startKey = utcDateKey(startMs);
  try {
    const byDay = await fetchGoCostByDay(apiKey, startKey, utcDateKey(nowMs), signal);
    let micro = 0;
    for (const key of dateKeysBetween(startKey, utcDateKey(nowMs))) {
      const cost = byDay.get(key) ?? 0;
      micro += key === startKey ? cost * (1 - dayFraction(startMs)) : cost;
    }
    const value = Math.round(micro / 1e6) / 100;
    cache.set(cacheKey, { at: nowMs, value });
    return value;
  } catch (error) {
    if (signal?.aborted) throw error;
    log().warn({ err: error instanceof Error ? error.message : String(error) }, "[opencode-go] gasto real do ciclo indispon\xEDvel");
    return null;
  }
}

// src/integrations/ia/features/opencode-quota/server/go-usage.ts
var log2 = () => loggerFor({ feature: "opencode-quota", source: "opencode-go" });
var globalStore2 = globalThis;
var store2 = () => globalStore2.__opencodeGoUsage ??= { status: /* @__PURE__ */ new Map(), hash: /* @__PURE__ */ new Map() };
function resetGoUsageCacheForTests() {
  globalStore2.__opencodeGoUsage = void 0;
}
var blank = (state, message, keyName = null) => ({
  state,
  message,
  checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
  keyName,
  scope: null,
  cycle: null,
  meters: [],
  monthPercent: null,
  limitReached: false,
  forecast: null,
  realCostUsd: null,
  realCostPartial: false,
  chart: null,
  chartMessage: null
});
async function resolveKeys(filter) {
  if (!filter || filter === USAGE_KEY_ALL) {
    const [keys, primary] = await Promise.all([getAiProviderKeyPool("ai_opencode_go"), getPrimaryAiProviderKey("ai_opencode_go")]);
    return keys.length ? { mode: "all", keys, primaryId: primary?.id ?? null } : { dto: blank("unconfigured", "Cadastre e coloque em uso uma chave do OpenCode Go para ver o consumo da assinatura.") };
  }
  if (API_KEY_ID_PATTERN.test(filter)) {
    const key = await getAiProviderKeyById("ai_opencode_go", filter);
    return key ? { mode: "key", keys: [key], primaryId: key.id } : { dto: blank("no-key", "A chave selecionada n\xE3o existe mais no chaveiro do OpenCode Go.") };
  }
  return { dto: blank("no-key", "Este filtro de chave n\xE3o aponta para uma assinatura: escolha \u201CTodas as chaves\u201D ou uma chave do chaveiro.") };
}
var statusHash = (status) => GO_METER_IDS.map((id) => {
  const meter = status.access.meters[id];
  return `${id}:${meterPercent(meter.usedMicroCents, meter.limitMicroCents)}:${meter.resetsAt ?? ""}`;
}).join("|");
async function readStatus(key, { force, nowMs }) {
  const state = store2();
  const hit = state.status.get(key.id);
  if (hit && nowMs - hit.at < (force ? GO_MIN_REFRESH_MS : GO_STATUS_CACHE_MS)) return { ...hit, fetched: false, changed: false };
  const entry = { at: nowMs, status: await fetchGoStatus(key.apiKey) };
  state.status.set(key.id, entry);
  const hash = statusHash(entry.status);
  const changed = state.hash.get(key.id) !== hash;
  if (changed) state.hash.set(key.id, hash);
  return { ...entry, fetched: true, changed };
}
async function readStatuses(keys, options) {
  const reads = await mapLimit(keys, GO_STATUS_CONCURRENCY, async (key) => {
    try {
      return { key, read: await readStatus(key, options) };
    } catch (error) {
      log2().warn({ keyId: key.id, status: error instanceof GoConsoleError ? error.status : null, err: error instanceof Error ? error.message : String(error) }, "[opencode-go] status da assinatura indispon\xEDvel");
      return { key, error: error instanceof GoConsoleError ? error.message : "N\xE3o foi poss\xEDvel ler a assinatura do OpenCode Go." };
    }
  });
  const changed = reads.filter((item) => "read" in item && item.read.changed);
  if (changed.length) {
    const at = Math.max(...changed.map((item) => "read" in item ? item.read.at : 0));
    await publishAppEvent(OPENCODE_GO_USAGE_UPDATED_EVENT, { checkedAt: new Date(at).toISOString() }).catch(() => void 0);
  }
  return reads;
}
function filterEndMs(query, nowMs) {
  return query.to ? Date.parse(query.to) : nowMs;
}
function metersOf(meters) {
  return GO_METER_IDS.map((id) => {
    const meter = meters[id];
    return { id, label: GO_METER_LABELS[id], percent: meterPercent(meter.usedMicroCents, meter.limitMicroCents), resetsAt: meter.resetsAt ?? null };
  });
}
var round1 = (value) => value === null ? null : Math.round(value * 10) / 10;
async function buildUsage(query, { force }) {
  const resolved = await resolveKeys(query.apiKey);
  if ("dto" in resolved) return resolved.dto;
  const { mode, keys, primaryId } = resolved;
  const nowMs = Date.now();
  const reads = await readStatuses(keys, { force, nowMs });
  const ok = reads.flatMap((item) => "read" in item ? [{ key: item.key, read: item.read, status: item.read.status }] : []);
  const failed = reads.flatMap((item) => "error" in item ? [{ name: item.key.name, message: item.error }] : []);
  if (!ok.length) return blank("error", failed[0]?.message ?? "N\xE3o foi poss\xEDvel ler a assinatura do OpenCode Go.", keys.length === 1 ? keys[0].name : null);
  const subscriptions = groupGoSubscriptions(ok).map((group) => ({
    keys: group.map((item) => item.key),
    // Chaves do mesmo workspace lidas em instantes diferentes: vale a leitura mais recente.
    status: group.reduce((latest, item) => item.read.at > latest.read.at ? item : latest).status,
    at: Math.min(...group.map((item) => item.read.at)),
    reread: force && group.some((item) => item.read.fetched),
    primary: group.some((item) => item.key.id === primaryId),
    name: group[0].key.name
  }));
  const reference = subscriptions[goReferenceIndex(subscriptions)];
  const startMs = Date.parse(reference.status.access.startsAt);
  const endMs = Date.parse(reference.status.access.endsAt);
  const meters = sumGoMeters(subscriptions.map((item) => item.status));
  const cycle = cycleFor({ startMs, endMs }, filterEndMs(query, nowMs));
  const historyFrom = addDaysKey(utcDateKey(nowMs), -GO_HISTORY_DAYS);
  const dates = cycleDayKeys(cycle, nowMs).filter((date) => date >= historyFrom);
  const preDatesOf = (sub) => goPreCycleDayKeys(startMs, Date.parse(sub.status.access.startsAt)).filter((date) => date >= historyFrom);
  const allowancesByProduct = /* @__PURE__ */ new Map();
  const allowancesFor = (sub) => {
    const product = sub.status.product;
    if (!allowancesByProduct.has(product)) {
      allowancesByProduct.set(
        product,
        // Prazo próprio: um catálogo que não responde vira "gráfico indisponível" sem prender os medidores.
        opencodeGoAllowances(product, { apiKey: sub.keys[0].apiKey, signal: AbortSignal.timeout(GO_REQUEST_TIMEOUT_MS) }).catch((error) => {
          log2().warn({ product, err: error instanceof Error ? error.message : String(error) }, "[opencode-go] cat\xE1logo de cotas indispon\xEDvel");
          return null;
        })
      );
    }
    return allowancesByProduct.get(product);
  };
  const [series, costs] = await Promise.all([
    (async () => {
      const result = [];
      for (const sub of subscriptions) {
        const allowances = await allowancesFor(sub);
        const key = sub.keys[0];
        const subDates = [.../* @__PURE__ */ new Set([...preDatesOf(sub), ...dates])];
        result.push(allowances ? await loadGoDays({ apiKey: key.apiKey, keyId: key.id, dates: subDates, allowances, nowMs, forceToday: sub.reread }) : null);
      }
      return result;
    })(),
    Promise.all(subscriptions.map((sub) => loadGoCycleCost({ apiKey: sub.keys[0].apiKey, keyId: sub.keys[0].id, startMs: Date.parse(sub.status.access.startsAt), nowMs, force: sub.reread })))
  ]);
  const totalLimit = subscriptions.reduce((total, sub) => total + sub.status.access.meters.month.limitMicroCents, 0);
  const monthRatio = subscriptions.reduce((total, sub, index) => {
    const month = sub.status.access.meters.month;
    const pre = goPreCycleRatio(series[index] ?? null, startMs, Date.parse(sub.status.access.startsAt));
    return total + (meterRatio(month.usedMicroCents, month.limitMicroCents) + pre) * month.limitMicroCents;
  }, 0) / totalLimit;
  const forecast = cycleForecast({ startMs, endMs, nowMs, percent: monthRatio });
  let chart = null;
  let chartMessage = null;
  if (series.some(Boolean)) {
    const days = combineGoDays(
      series.map((item, index) => ({ days: item, weight: subscriptions[index].status.access.meters.month.limitMicroCents })),
      dates
    );
    chart = buildCycleChart({ cycle, nowMs, days, monthRatio, forecast, historyFrom });
  } else chartMessage = "N\xE3o foi poss\xEDvel ler o cat\xE1logo de modelos do OpenCode Go (cota de cada modelo): o gr\xE1fico di\xE1rio ficou indispon\xEDvel.";
  const knownCosts = costs.filter((cost) => cost !== null);
  const realCostUsd = knownCosts.length ? Math.round(knownCosts.reduce((total, cost) => total + cost, 0) * 100) / 100 : null;
  const okKeys = ok.map((item) => item.key);
  const scope = {
    mode,
    keys: subscriptions.flatMap((sub, index) => sub.keys.map((key) => ({ name: key.name, subscription: index }))),
    subscriptions: subscriptions.length,
    failed,
    cycleKeyName: subscriptions.length > 1 ? reference.name : null,
    cyclesDiffer: subscriptions.some((sub) => sub.status.access.startsAt !== reference.status.access.startsAt || sub.status.access.endsAt !== reference.status.access.endsAt)
  };
  return {
    state: "ok",
    message: null,
    // A leitura mais antiga: o aviso de "desatualizado" vale para a soma inteira.
    checkedAt: new Date(Math.min(...subscriptions.map((sub) => sub.at))).toISOString(),
    keyName: mode === "key" || okKeys.length === 1 ? okKeys[0].name : null,
    scope,
    cycle: { startsAt: reference.status.access.startsAt, endsAt: reference.status.access.endsAt },
    meters: metersOf(meters),
    monthPercent: meterPercent(monthRatio, 100),
    limitReached: forecast.limitReached,
    forecast: {
      dailyAverage: round1(forecast.dailyAverage),
      projectedPercent: round1(forecast.projectedPercent),
      crossesAt: forecast.crossesAtMs === null ? null : new Date(forecast.crossesAtMs).toISOString()
    },
    realCostUsd,
    realCostPartial: realCostUsd !== null && knownCosts.length < costs.length,
    chart,
    chartMessage
  };
}
function getOpencodeGoUsage(query = {}) {
  return buildUsage(query, { force: false });
}
function refreshOpencodeGoUsage(query = {}) {
  return buildUsage(query, { force: true });
}
async function runOpencodeGoUsageRefresh() {
  const keys = await getAiProviderKeyPool("ai_opencode_go");
  if (!keys.length) return "Sem chave do OpenCode Go em uso";
  const reads = await readStatuses(keys, { force: true, nowMs: Date.now() });
  const lines = reads.map((item) => {
    const text = "read" in item ? metersOf(item.read.status.access.meters).map((meter) => `${meter.label} ${meter.percent.toLocaleString("pt-BR")}%`).join(" \xB7 ") : item.error;
    return keys.length === 1 ? text : `${item.key.name}: ${text}`;
  });
  return lines.join(" | ");
}

export { filterEndMs, getOpencodeGoUsage, refreshOpencodeGoUsage, resetGoUsageCacheForTests, runOpencodeGoUsageRefresh };
