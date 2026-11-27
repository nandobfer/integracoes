import { fetchCcSummary } from './chunk-LFXWCYW4.js';
import { ccSeriesBoundaries, ccDailyCredits } from './chunk-P4LDQBT3.js';
import { utcDateKey } from './chunk-USHO2C2J.js';
import { CC_SERIES_CONCURRENCY, CC_FAILED_DAY_CACHE_MS, CC_RECENT_DAY_CACHE_MS, CC_CLOSED_DAY_CACHE_MS } from './chunk-24AHAB77.js';
import { loggerFor } from './chunk-2LBP6FIX.js';

// src/integrations/ia/features/command-code-usage/server/series.ts
var log = () => loggerFor({ feature: "command-code-usage", source: "command-code" });
var globalStore = globalThis;
var store = () => globalStore.__commandCodeSeries ??= /* @__PURE__ */ new Map();
function resetCcSeriesCacheForTests() {
  globalStore.__commandCodeSeries = void 0;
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
async function loadCcDays(options) {
  const { apiKey, keyId, orgId, cycleStartMs, nowMs, forceToday } = options;
  const boundaries = ccSeriesBoundaries(cycleStartMs, nowMs);
  const today = utcDateKey(nowMs);
  const cache = store();
  const cacheKey = (date) => `${keyId}:${cycleStartMs}:${date}`;
  const result = /* @__PURE__ */ new Map();
  const missing = [];
  boundaries.forEach((boundary, index) => {
    const hit = cache.get(cacheKey(boundary.date));
    const fresh = hit && nowMs - hit.at < hit.ttl && !(forceToday && boundary.date === today);
    if (fresh) result.set(boundary.date, hit.value);
    else missing.push(index);
  });
  if (!missing.length) return result;
  const needed = [...new Set(missing.flatMap((index) => index + 1 < boundaries.length ? [index, index + 1] : [index]))].sort((a, b) => a - b);
  const totals = new Array(boundaries.length).fill(null);
  await mapLimit(needed, CC_SERIES_CONCURRENCY, async (index) => {
    try {
      const summary = await fetchCcSummary(apiKey, orgId, boundaries[index].sinceMs);
      totals[index] = summary.totalMonthlyCredits ?? null;
    } catch (error) {
      log().warn({ date: boundaries[index].date, err: error instanceof Error ? error.message : String(error) }, "[command-code] limite da s\xE9rie indispon\xEDvel");
    }
  });
  const computed = ccDailyCredits(boundaries, totals);
  for (const index of missing) {
    const date = boundaries[index].date;
    const value = computed.get(date) ?? { credits: null, partial: false };
    const ttl = value.credits === null ? CC_FAILED_DAY_CACHE_MS : date === today ? CC_RECENT_DAY_CACHE_MS : CC_CLOSED_DAY_CACHE_MS;
    cache.set(cacheKey(date), { at: nowMs, ttl, value });
    result.set(date, value);
  }
  return result;
}

export { loadCcDays, mapLimit, resetCcSeriesCacheForTests };
