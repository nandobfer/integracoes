import { USAGE_DISPLAY_TIME_ZONE } from './chunk-4MWILBR4.js';

// src/integrations/ia/features/subscription-usage/cycle-logic.ts
var DAY_MS = 864e5;
var roundTo = (value, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
function utcDateKey(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}
function dayStartMs(key) {
  return Date.parse(`${key}T00:00:00.000Z`);
}
function addDaysKey(key, days) {
  return utcDateKey(dayStartMs(key) + days * DAY_MS);
}
function dateKeysBetween(from, to) {
  const keys = [];
  for (let key = from; key <= to; key = addDaysKey(key, 1)) keys.push(key);
  return keys;
}
function dayFraction(ms) {
  return (ms - dayStartMs(utcDateKey(ms))) / DAY_MS;
}
function meterRatio(used, limit) {
  return limit > 0 ? used / limit * 100 : 0;
}
function meterPercent(used, limit) {
  return Math.floor(meterRatio(used, limit) * 10 + 1e-9) / 10;
}
function cycleForecast({ startMs, endMs, nowMs, percent }) {
  const elapsed = nowMs - startMs;
  const limitReached = percent >= 100;
  const dailyAverage = elapsed > 0 ? percent * DAY_MS / elapsed : null;
  if (limitReached || elapsed < DAY_MS || nowMs >= endMs) return { dailyAverage, projectedPercent: null, crossesAtMs: null, limitReached };
  const projectedPercent = percent * (endMs - startMs) / elapsed;
  const crossesAtMs = percent > 0 ? startMs + elapsed * 100 / percent : null;
  return { dailyAverage, projectedPercent, crossesAtMs: crossesAtMs !== null && crossesAtMs < endMs ? crossesAtMs : null, limitReached };
}
function subUtcMonths(ms, months) {
  const date = new Date(ms);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(date.getUTCDate(), lastDay), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds());
}
function cycleFor(current, toMs) {
  if (toMs >= current.startMs) return { ...current, current: true };
  let end = current.startMs;
  for (let back = 1; back <= 36; back++) {
    const start = subUtcMonths(current.startMs, back);
    if (toMs >= start) return { startMs: start, endMs: end, current: false };
    end = start;
  }
  return { startMs: subUtcMonths(current.startMs, 37), endMs: end, current: false };
}
function cycleDayKeys(cycle, untilMs) {
  const last = Math.min(cycle.endMs - 1, untilMs);
  return last < cycle.startMs ? [] : dateKeysBetween(utcDateKey(cycle.startMs), utcDateKey(last));
}
var Y_MIN = 110;
var Y_TICK_MANTISSAS = [1, 2, 5];
var Y_MAX_TICKS = 6;
var Y_TICK_GAP = 0.08;
function cycleYMax(values) {
  const top = Math.max(0, ...values);
  return Math.max(Y_MIN, Math.floor(top / 10) * 10 + 10);
}
function cycleYTicks(yMax) {
  for (let index = 0; ; index++) {
    const step = Y_TICK_MANTISSAS[(index + 2) % 3] * 10 ** (Math.floor((index + 2) / 3) + 1);
    const ticks = /* @__PURE__ */ new Set([0]);
    if (100 >= yMax * Y_TICK_GAP) ticks.add(100);
    for (let value = step; value < yMax; value += step) {
      if (yMax - value >= yMax * Y_TICK_GAP) ticks.add(value);
    }
    if (ticks.size + 1 > Y_MAX_TICKS) continue;
    return [...[...ticks].sort((a, b) => a - b), yMax];
  }
}
function buildCycleChart(input) {
  const { cycle, nowMs, days, monthRatio, forecast, historyFrom } = input;
  const live = cycle.current && nowMs < cycle.endMs;
  const untilMs = live ? nowMs : cycle.endMs;
  const points = [{ t: cycle.startMs, date: utcDateKey(cycle.startMs), dayPercent: null, usage: 0, forecast: null, dayForecast: null }];
  let cumulative = 0;
  let missingDays = 0;
  let partialDays = 0;
  let incompleteDays = 0;
  for (const key of cycleDayKeys(cycle, untilMs - 1)) {
    const dayStart = dayStartMs(key);
    const dayEnd = dayStart + DAY_MS;
    const from = Math.max(dayStart, cycle.startMs);
    const to = Math.min(dayEnd, cycle.endMs);
    const isToday = live && nowMs < dayEnd;
    const day = days.get(key);
    const percent = day?.percent ?? null;
    if (percent === null && !isToday) missingDays++;
    else if (day?.partial) partialDays++;
    if (percent !== null && day?.incomplete) incompleteDays++;
    if (isToday) break;
    const share = percent === null ? null : percent * ((to - from) / DAY_MS);
    cumulative += share ?? 0;
    points.push({ t: to, date: key, dayPercent: share === null ? null : roundTo(share), usage: percent === null ? null : roundTo(cumulative), forecast: null, dayForecast: null });
  }
  let today = null;
  let crossing = null;
  let forecastEnd = null;
  if (live) {
    const key = utcDateKey(nowMs);
    const todayPercent = days.get(key)?.percent ?? null;
    const value = roundTo(monthRatio);
    points.push({ t: nowMs, date: key, dayPercent: todayPercent === null ? null : roundTo(todayPercent), usage: value, forecast: forecast.projectedPercent !== null ? value : null, dayForecast: null });
    today = { t: nowMs, percent: value };
    if (forecast.projectedPercent !== null) {
      const rate = monthRatio / (nowMs - cycle.startMs);
      let previous = nowMs;
      for (const dayKey of dateKeysBetween(utcDateKey(nowMs), utcDateKey(cycle.endMs - 1))) {
        const t = Math.min(dayStartMs(dayKey) + DAY_MS, cycle.endMs);
        if (t <= previous) continue;
        const atEnd = t === cycle.endMs;
        points.push({ t, date: dayKey, dayPercent: null, usage: null, forecast: atEnd ? roundTo(forecast.projectedPercent) : roundTo(monthRatio + rate * (t - nowMs)), dayForecast: roundTo(rate * (t - previous)) });
        previous = t;
      }
      forecastEnd = { t: cycle.endMs, percent: roundTo(forecast.projectedPercent, 1) };
      if (forecast.crossesAtMs !== null) crossing = { t: forecast.crossesAtMs, value: 100, label: formatUsageDate(new Date(forecast.crossesAtMs).toISOString()) };
    }
  }
  const values = points.flatMap((point) => [point.usage ?? 0, point.forecast ?? 0]);
  return {
    cycle: { startsAt: new Date(cycle.startMs).toISOString(), endsAt: new Date(cycle.endMs).toISOString(), current: cycle.current },
    points,
    today,
    crossing,
    forecastEnd,
    yMax: cycleYMax(values),
    missingDays,
    partialDays,
    incompleteDays,
    historyFrom
  };
}
function zonedParts(ms) {
  const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: USAGE_DISPLAY_TIME_ZONE, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms));
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}
function formatUsageDateTime(iso) {
  const parts = zonedParts(Date.parse(iso));
  return `${parts.day}/${parts.month} \xE0s ${parts.hour}:${parts.minute}`;
}
var MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function formatUsageDate(iso) {
  const parts = zonedParts(Date.parse(iso));
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]}`;
}
function axisDateLabel(ms) {
  return formatUsageDate(new Date(ms).toISOString()).toUpperCase();
}
function formatUsageFullDate(ms) {
  const parts = zonedParts(ms);
  return `${parts.day}/${parts.month}/${parts.year}`;
}
function cycleAxisTicks(startMs, endMs, crossingMs) {
  const span = endMs - startMs;
  const fixed = [{ t: startMs, highlight: false }, ...crossingMs !== null ? [{ t: crossingMs, highlight: true }] : [], { t: endMs, highlight: false }];
  const thirds = [startMs + span / 3, startMs + 2 * span / 3].filter((t) => fixed.every((tick) => Math.abs(tick.t - t) >= 3 * DAY_MS));
  return [...fixed, ...thirds.map((t) => ({ t, highlight: false }))].sort((a, b) => a.t - b.t);
}
function formatUsagePercent(value, digits = 1) {
  return `${value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}
function formatUsageUsd(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "USD" });
}
function isUsageStale(checkedAt, nowMs, staleAfterMs) {
  const at = Date.parse(checkedAt);
  return Number.isFinite(at) && nowMs - at > staleAfterMs;
}
function usageStatusLine(data) {
  if (data.limitReached) return { text: "Limite mensal atingido", tone: "destructive" };
  if (data.forecast?.crossesAt) return { text: `No ritmo atual, atinge o limite em ${formatUsageDate(data.forecast.crossesAt)}`, tone: "warning" };
  if (data.forecast?.projectedPercent !== null && data.forecast?.projectedPercent !== void 0) return { text: `Previs\xE3o de ${formatUsagePercent(data.forecast.projectedPercent)} at\xE9 a renova\xE7\xE3o`, tone: "muted" };
  return null;
}

export { DAY_MS, addDaysKey, axisDateLabel, buildCycleChart, cycleAxisTicks, cycleDayKeys, cycleFor, cycleForecast, cycleYMax, cycleYTicks, dateKeysBetween, dayFraction, dayStartMs, formatUsageDate, formatUsageDateTime, formatUsageFullDate, formatUsagePercent, formatUsageUsd, isUsageStale, meterPercent, meterRatio, roundTo, subUtcMonths, usageStatusLine, utcDateKey };
