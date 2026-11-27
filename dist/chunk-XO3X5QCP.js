import { GO_METER_IDS } from './chunk-OS6DGMQR.js';
import { dayStartMs, dateKeysBetween, utcDateKey, DAY_MS } from './chunk-USHO2C2J.js';

// src/integrations/ia/features/opencode-quota/go-logic.ts
function costToPercent(costMicroCents, allowanceUsd) {
  return costMicroCents / 1e6 / allowanceUsd;
}
function dayPercentFromModels(items, allowances) {
  let percent = 0;
  let partial = false;
  for (const item of items) {
    if (item.costMicroCents <= 0) continue;
    const allowance = allowances.get(item.model);
    if (!allowance) {
      partial = true;
      continue;
    }
    percent += costToPercent(item.costMicroCents, allowance);
  }
  return { percent, partial };
}
function goSubscriptionSignature(status) {
  const limits = GO_METER_IDS.map((id) => status.access.meters[id].limitMicroCents);
  return [status.access.startsAt, status.access.endsAt, ...limits].join("|");
}
function groupGoSubscriptions(reads) {
  const groups = /* @__PURE__ */ new Map();
  for (const read of reads) {
    const signature = goSubscriptionSignature(read.status);
    const group = groups.get(signature);
    if (group) group.push(read);
    else groups.set(signature, [read]);
  }
  return [...groups.values()];
}
function goPreCycleRatio(days, fromMs, toMs) {
  if (!days || toMs <= fromMs) return 0;
  let ratio = 0;
  for (const key of goPreCycleDayKeys(fromMs, toMs)) {
    const percent = days.get(key)?.percent ?? null;
    if (percent === null) continue;
    const start = dayStartMs(key);
    ratio += percent * ((Math.min(start + DAY_MS, toMs) - Math.max(start, fromMs)) / DAY_MS);
  }
  return ratio;
}
function goPreCycleDayKeys(fromMs, toMs) {
  return toMs <= fromMs ? [] : dateKeysBetween(utcDateKey(fromMs), utcDateKey(toMs - 1));
}
function sumGoMeters(statuses) {
  const sum = (id) => {
    let usedMicroCents = 0;
    let limitMicroCents = 0;
    let resetsAt = null;
    for (const status of statuses) {
      const meter = status.access.meters[id];
      usedMicroCents += meter.usedMicroCents;
      limitMicroCents += meter.limitMicroCents;
      if (meter.resetsAt && (resetsAt === null || Date.parse(meter.resetsAt) < Date.parse(resetsAt))) resetsAt = meter.resetsAt;
    }
    return { usedMicroCents, limitMicroCents, resetsAt };
  };
  return { fiveHour: sum("fiveHour"), week: sum("week"), month: sum("month") };
}
function goReferenceIndex(subscriptions) {
  let best = 0;
  for (let index = 1; index < subscriptions.length; index++) {
    const a = subscriptions[index];
    const b = subscriptions[best];
    const byEnd = Date.parse(a.status.access.endsAt) - Date.parse(b.status.access.endsAt);
    const byLimit = b.status.access.meters.month.limitMicroCents - a.status.access.meters.month.limitMicroCents;
    const byPrimary = Number(b.primary) - Number(a.primary);
    const order = byEnd || byLimit || byPrimary || a.name.localeCompare(b.name, "pt-BR");
    if (order < 0) best = index;
  }
  return best;
}
function combineGoDays(series, dates) {
  const only = series.length === 1 ? series[0].days : null;
  if (only) return new Map(only);
  const totalWeight = series.reduce((total, item) => total + item.weight, 0);
  const combined = /* @__PURE__ */ new Map();
  for (const date of dates) {
    let weighted = 0;
    let known = 0;
    let partial = false;
    for (const item of series) {
      const day = item.days?.get(date);
      if (!day || day.percent === null) continue;
      known++;
      weighted += day.percent * item.weight;
      partial ||= day.partial;
    }
    if (known === 0 || totalWeight <= 0) combined.set(date, { percent: null, partial: false });
    else combined.set(date, { percent: weighted / totalWeight, partial, ...known < series.length ? { incomplete: true } : {} });
  }
  return combined;
}
var plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
function goKeyLabel(scope, keyName) {
  if (!scope || scope.keys.length <= 1) {
    const name = scope?.keys[0]?.name ?? keyName;
    return name ? `Chave: ${name}` : null;
  }
  const keys = `Chaves: ${scope.keys.length}`;
  return scope.subscriptions < scope.keys.length ? `${keys} (${plural(scope.subscriptions, "assinatura", "assinaturas")})` : keys;
}
function goSharedKeyGroups(scope) {
  if (!scope) return [];
  const groups = /* @__PURE__ */ new Map();
  for (const key of scope.keys) groups.set(key.subscription, [...groups.get(key.subscription) ?? [], key.name]);
  return [...groups.values()].filter((names) => names.length > 1);
}
function goConsoleStatusMessage(status, body = "") {
  if (status === 401) return "O OpenCode Go recusou a chave (HTTP 401). Confira a chave em uso em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A OpenCode Go.";
  if (status === 403 && /\b1010\b/.test(body)) return "O Cloudflare bloqueou o acesso ao Console do OpenCode Go (Error 1010). Tente novamente mais tarde.";
  if (status === 403) return "A chave n\xE3o tem acesso ao Console do OpenCode Go (HTTP 403).";
  if (status === 404) return "O Console do OpenCode Go n\xE3o tem mais este endpoint (HTTP 404): a API interna mudou.";
  if (status === 429) return "O Console do OpenCode Go limitou as consultas (HTTP 429). Tente novamente em alguns minutos.";
  return `O Console do OpenCode Go respondeu HTTP ${status}.`;
}
var GO_CONSOLE_FORMAT_MESSAGE = "O Console do OpenCode Go respondeu num formato n\xE3o reconhecido: a API interna pode ter mudado.";

export { GO_CONSOLE_FORMAT_MESSAGE, combineGoDays, costToPercent, dayPercentFromModels, goConsoleStatusMessage, goKeyLabel, goPreCycleDayKeys, goPreCycleRatio, goReferenceIndex, goSharedKeyGroups, goSubscriptionSignature, groupGoSubscriptions, sumGoMeters };
