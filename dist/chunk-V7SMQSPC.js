import { fetchGoCostByDay, fetchGoModelsCost } from './chunk-IY2O3FEW.js';
import { dayPercentFromModels } from './chunk-XO3X5QCP.js';
import { GO_SERIES_CONCURRENCY, GO_RECENT_DAY_CACHE_MS, GO_FAILED_DAY_CACHE_MS, GO_CLOSED_DAY_CACHE_MS } from './chunk-OS6DGMQR.js';
import { utcDateKey, dateKeysBetween, dayFraction, addDaysKey } from './chunk-USHO2C2J.js';
import { loggerFor } from './chunk-2LBP6FIX.js';

// src/integrations/ia/features/opencode-quota/server/go-series.ts
var log = () => loggerFor({ feature: "opencode-quota", source: "opencode-go" });
var globalStore = globalThis;
var store = () => globalStore.__opencodeGoSeries ??= { days: /* @__PURE__ */ new Map(), cost: /* @__PURE__ */ new Map() };
function resetGoSeriesCacheForTests() {
  globalStore.__opencodeGoSeries = void 0;
}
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

export { loadGoCycleCost, loadGoDays, mapLimit, resetGoSeriesCacheForTests };
