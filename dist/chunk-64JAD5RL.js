import { meterPercent, utcDateKey, dayStartMs, DAY_MS } from './chunk-MYRT3MRN.js';
import { aiAppName } from './chunk-KLBU2D5H.js';

// src/integrations/ia/features/command-code-usage/constants.ts
var COMMAND_CODE_USAGE_UPDATED_EVENT = "command-code-usage-updated";
var CC_READ_CACHE_MS = 6e4;
var CC_MIN_REFRESH_MS = 3e4;
var CC_FAILED_DAY_CACHE_MS = 9e4;
var CC_RECENT_DAY_CACHE_MS = 10 * 6e4;
var CC_CLOSED_DAY_CACHE_MS = 6 * 60 * 6e4;
var CC_SERIES_CONCURRENCY = 5;
var CC_READ_CONCURRENCY = 4;
var CC_REQUEST_TIMEOUT_MS = 15e3;
var CC_METER_LABELS = { fiveHour: "5h", weekly: "Semanal", month: "Mensal" };
var CC_WINDOW_IDS = ["fiveHour", "weekly"];

// src/integrations/ia/features/command-code-usage/logic.ts
function ccAccountKey(whoami) {
  if (whoami.org?.id) return `org:${whoami.org.id}`;
  if (whoami.user?.id) return `user:${whoami.user.id}`;
  return null;
}
function groupCcAccounts(reads) {
  const groups = /* @__PURE__ */ new Map();
  reads.forEach((read, index) => {
    const key = read.account ?? `key:${index}`;
    const group = groups.get(key);
    if (group) group.push(read);
    else groups.set(key, [read]);
  });
  return [...groups.values()];
}
function windowOf(credits, id) {
  const window = credits.windowLimits?.[id];
  if (!window || !(window.cap > 0)) return null;
  return { used: Math.max(0, window.used), cap: window.cap, resetAt: window.resetAt ?? null };
}
function hasCcWindows(credits) {
  if (credits.windowLimits?.limited === false) return false;
  return CC_WINDOW_IDS.some((id) => windowOf(credits, id) !== null);
}
function ccMonthPool(usedCycle, remaining) {
  if (typeof usedCycle !== "number" || !Number.isFinite(usedCycle)) return null;
  const used = Math.max(0, usedCycle);
  const pool = used + Math.max(0, remaining);
  return pool > 0 ? { used, pool } : null;
}
function sumCcMeters(accounts) {
  const meters = [];
  for (const id of CC_WINDOW_IDS) {
    const windows = accounts.map((account) => windowOf(account.credits, id)).filter((window) => window !== null);
    if (!windows.length) continue;
    const used = windows.reduce((total, window) => total + window.used, 0);
    const cap = windows.reduce((total, window) => total + window.cap, 0);
    const resets = windows.map((window) => window.resetAt).filter((reset) => reset !== null);
    const resetsAt = resets.length ? resets.reduce((nearest, reset) => Date.parse(reset) < Date.parse(nearest) ? reset : nearest) : null;
    meters.push({ id, label: CC_METER_LABELS[id], percent: meterPercent(used, cap), resetsAt });
  }
  if (accounts.length && accounts.every((account) => account.month)) {
    const used = accounts.reduce((total, account) => total + account.month.used, 0);
    const pool = accounts.reduce((total, account) => total + account.month.pool, 0);
    meters.push({ id: "month", label: CC_METER_LABELS.month, percent: meterPercent(used, pool), resetsAt: null });
  }
  return meters;
}
function ccExtraCredits(accounts) {
  const total = accounts.reduce((sum, item) => sum + Math.max(0, item.credits.purchasedCredits ?? 0) + Math.max(0, item.credits.freeCredits ?? 0), 0);
  return total > 0 ? Math.round(total * 100) / 100 : null;
}
function ccSeriesBoundaries(cycleStartMs, nowMs) {
  if (nowMs <= cycleStartMs) return [];
  const boundaries = [{ date: utcDateKey(cycleStartMs), sinceMs: cycleStartMs }];
  for (let start = dayStartMs(utcDateKey(cycleStartMs)) + DAY_MS; start <= nowMs; start += DAY_MS) boundaries.push({ date: utcDateKey(start), sinceMs: start });
  return boundaries;
}
function ccDailyCredits(boundaries, totals) {
  const days = /* @__PURE__ */ new Map();
  boundaries.forEach((boundary, index) => {
    const current = totals[index] ?? null;
    const next = index + 1 < boundaries.length ? totals[index + 1] ?? null : 0;
    if (current === null || next === null) {
      days.set(boundary.date, { credits: null, partial: false });
      return;
    }
    const diff = current - next;
    days.set(boundary.date, diff < 0 ? { credits: 0, partial: true } : { credits: diff, partial: false });
  });
  return days;
}
function combineCcDays(series, dates, cycleStartMs) {
  const totalPool = series.reduce((total, item) => total + item.pool, 0);
  const firstDate = utcDateKey(cycleStartMs);
  const firstShare = (dayStartMs(firstDate) + DAY_MS - cycleStartMs) / DAY_MS;
  const combined = /* @__PURE__ */ new Map();
  for (const date of dates) {
    let credits = 0;
    let known = 0;
    let partial = false;
    for (const item of series) {
      const day = item.days?.get(date);
      if (!day || day.credits === null) continue;
      known++;
      credits += day.credits;
      partial ||= day.partial;
    }
    if (known === 0 || totalPool <= 0) {
      combined.set(date, { percent: null, partial: false });
      continue;
    }
    const share = date === firstDate && firstShare > 0 ? firstShare : 1;
    combined.set(date, { percent: credits / totalPool * 100 / share, partial, ...known < series.length ? { incomplete: true } : {} });
  }
  return combined;
}
function ccReferenceIndex(accounts) {
  let best = 0;
  for (let index = 1; index < accounts.length; index++) {
    const a = accounts[index];
    const b = accounts[best];
    const order = a.endMs - b.endMs || b.pool - a.pool || Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name, "pt-BR");
    if (order < 0) best = index;
  }
  return best;
}
var plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
function ccKeyLabel(scope, keyName) {
  if (!scope || scope.keys.length <= 1) {
    const name = scope?.keys[0]?.name ?? keyName;
    return name ? `Chave: ${name}` : null;
  }
  const keys = `Chaves: ${scope.keys.length}`;
  return scope.accounts < scope.keys.length ? `${keys} (${plural(scope.accounts, "conta", "contas")})` : keys;
}
function ccAlphaStatusMessage(status) {
  if (status === 401) return { message: "O Command Code recusou a chave na API da CLI (HTTP 401). Confira a chave em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A Command Code.", unavailable: false };
  if (status === 403) return { message: "A chave n\xE3o tem acesso aos dados de uso do Command Code (HTTP 403).", unavailable: false };
  if (status === 404)
    return {
      message: `A API da CLI do Command Code (/alpha) n\xE3o respondeu este endpoint (HTTP 404): a assinatura n\xE3o \xE9 leg\xEDvel por ela no momento. O consumo medido pelo ${aiAppName()} continua abaixo.`,
      unavailable: true
    };
  if (status === 429) return { message: "O Command Code limitou as consultas de uso (HTTP 429). Tente novamente em alguns minutos.", unavailable: false };
  return { message: `A API da CLI do Command Code respondeu HTTP ${status}.`, unavailable: false };
}
function ccFormatMessage(endpoint, fields) {
  return `A API da CLI do Command Code respondeu num formato n\xE3o reconhecido em ${endpoint}${fields.length ? ` (campos: ${fields.join(", ")})` : ""}: a assinatura n\xE3o \xE9 leg\xEDvel por ela no momento. O consumo medido pelo ${aiAppName()} continua abaixo.`;
}

export { CC_CLOSED_DAY_CACHE_MS, CC_FAILED_DAY_CACHE_MS, CC_MIN_REFRESH_MS, CC_READ_CACHE_MS, CC_READ_CONCURRENCY, CC_RECENT_DAY_CACHE_MS, CC_REQUEST_TIMEOUT_MS, CC_SERIES_CONCURRENCY, COMMAND_CODE_USAGE_UPDATED_EVENT, ccAccountKey, ccAlphaStatusMessage, ccDailyCredits, ccExtraCredits, ccFormatMessage, ccKeyLabel, ccMonthPool, ccReferenceIndex, ccSeriesBoundaries, combineCcDays, groupCcAccounts, hasCcWindows, sumCcMeters };
