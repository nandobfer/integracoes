import { AiSubscriptionDay } from './chunk-IDVMMPRZ.js';
import { utcDateKey, brasiliaDateKey, formatUsd, formatBrl } from './chunk-H6DPI6MI.js';
import { billingOf } from './chunk-OHJZYKOL.js';
import { AiConsumption } from './chunk-AQ5TDHGU.js';
import { aiAppName } from './chunk-KLBU2D5H.js';
import { dbConnect } from './chunk-NH4MSVIR.js';
import './chunk-W2OY6UOL.js';

// src/integrations/ia/features/ai-billing/credits.ts
function creditsStartOf(billing) {
  return billing.startsAt ?? (billing.setAt ? billing.setAt.slice(0, 10) : null);
}
function creditsStateAt(billing, at, dateKey, options = {}) {
  const start = creditsStartOf(billing);
  const paidUsd = billing.paidCurrency === "USD" ? billing.paidAmount : billing.paidAmount === 0 ? 0 : options.paidUsdRate ? billing.paidAmount / options.paidUsdRate : null;
  const ratio = paidUsd === null ? null : Math.min(1, paidUsd / billing.faceValueUsd);
  if (start && dateKey < start) return { status: "not-started", ratio };
  if (billing.expiresAt && dateKey > billing.expiresAt) return { status: "expired", ratio };
  if (billing.exhaustedAt && dateKey >= billing.exhaustedAt) return { status: "exhausted", ratio };
  if (options.autoExhaustedAt && at.getTime() >= options.autoExhaustedAt.getTime()) return { status: "exhausted", ratio };
  return { status: "valid", ratio };
}
function autoExhaustionAt(steps, faceValueUsd) {
  let total = 0;
  const sorted = [...steps].sort((a, b) => a.at.getTime() - b.at.getTime());
  for (let index = 0; index < sorted.length; index++) {
    total += Math.max(0, sorted[index].listUsd);
    if (total >= faceValueUsd) return sorted[index + 1]?.at ?? new Date(sorted[index].at.getTime() + 1);
  }
  return null;
}

// src/integrations/ia/features/ai-billing/cycle.ts
var DAY_MS = 864e5;
var daysInMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
var keyOf = (year, month, day) => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
function renewalIn(year, month, renewalDay) {
  const normalized = new Date(Date.UTC(year, month, 1));
  return keyOf(normalized.getUTCFullYear(), normalized.getUTCMonth(), Math.min(renewalDay, daysInMonth(normalized.getUTCFullYear(), normalized.getUTCMonth())));
}
function cycleFor(dateKey, renewalDay) {
  const [year, month] = dateKey.split("-").map(Number);
  const thisMonth = renewalIn(year, month - 1, renewalDay);
  const start = dateKey >= thisMonth ? thisMonth : renewalIn(year, month - 2, renewalDay);
  const [sy, sm] = start.split("-").map(Number);
  const end = renewalIn(sy, sm, renewalDay);
  return { start, end, days: Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS) };
}
function monthlyWithFees(billing) {
  return billing.amount * (1 + (billing.iofPercent ?? 0) / 100);
}
function dailyQuota(billing, dateKey) {
  return monthlyWithFees(billing) / cycleFor(dateKey, billing.renewalDay).days;
}

// src/integrations/ia/features/ai-billing/effective.ts
var SUBSCRIPTION_API_PROVIDERS = ["opencode-go", "command-code"];
function hasSubscriptionApi(provider) {
  return SUBSCRIPTION_API_PROVIDERS.includes(provider);
}

// src/integrations/ia/features/ai-billing/server/key-notices.ts
var DAY_MS2 = 864e5;
var money = (value, currency) => currency === "USD" ? formatUsd(value) : formatBrl(value);
var samePlan = (a, b) => a.amount === b.amount && a.currency === b.currency && a.renewalDay === b.renewalDay && (a.iofPercent ?? 0) === (b.iofPercent ?? 0);
async function keyBillingNotices(provider, items, now = /* @__PURE__ */ new Date()) {
  await dbConnect();
  const notices = /* @__PURE__ */ new Map();
  const push = (keyId, text) => notices.set(keyId, [...notices.get(keyId) ?? [], text]);
  const plans = new Map(items.map((item) => [item.id, billingOf(item.billing)]));
  const names = new Map(items.map((item) => [item.id, item.name]));
  const today = utcDateKey(now);
  for (const [keyId, billing] of plans) {
    if (billing.mode === "credits") {
      const start = creditsStartOf(billing);
      const rows = await AiConsumption.find({ apiKeyId: keyId, ...start ? { createdAt: { $gte: /* @__PURE__ */ new Date(`${start}T03:00:00Z`) } } : {}, "listCost.usd": { $ne: null } }).select({ createdAt: 1, "listCost.usd": 1 }).lean();
      const used = rows.reduce((sum, row) => sum + row.listCost.usd, 0);
      const state = creditsStateAt(billing, now, brasiliaDateKey(now), { autoExhaustedAt: autoExhaustionAt(rows.map((row) => ({ at: new Date(row.createdAt), listUsd: row.listCost.usd })), billing.faceValueUsd), paidUsdRate: 1 });
      if (state.status === "expired") push(keyId, "Cr\xE9ditos vencidos: as chamadas usam o custo de tabela (pago por uso).");
      else if (state.status === "exhausted") push(keyId, "Cr\xE9ditos esgotados: as chamadas usam o custo de tabela (pago por uso).");
      else push(keyId, `${aiAppName()} j\xE1 usou ${formatUsd(used)} de ${formatUsd(billing.faceValueUsd)} (custo de tabela).`);
      continue;
    }
    if (billing.mode !== "subscription") continue;
    const cycle = cycleFor(today, billing.renewalDay);
    const dates = [];
    for (let ms = Date.parse(`${cycle.start}T00:00:00Z`); ms <= Date.parse(`${today}T00:00:00Z`); ms += DAY_MS2) dates.push(utcDateKey(new Date(ms)));
    let idleDays = 0;
    if (hasSubscriptionApi(provider)) {
      const docs = await AiSubscriptionDay.find({ provider, keyIds: keyId, date: { $in: dates } }).lean();
      const totals = new Map(docs.map((doc) => [doc.date, doc.total]));
      idleDays = dates.filter((date) => date !== today && totals.get(date) === 0).length;
      const latest = [...docs].sort((a, b) => b.date.localeCompare(a.date))[0];
      for (const otherId of latest?.keyIds ?? []) {
        const other = plans.get(otherId);
        if (otherId === keyId || !other) continue;
        if (other.mode !== "subscription") push(keyId, `A chave ${names.get(otherId) ?? otherId} \xE9 da mesma assinatura e est\xE1 sem plano de assinatura.`);
        else if (!samePlan(billing, other)) push(keyId, `A chave ${names.get(otherId) ?? otherId} \xE9 da mesma assinatura com valores diferentes: confira o plano das duas.`);
      }
    } else {
      const rows = await AiConsumption.aggregate([
        { $match: { apiKeyId: keyId, createdAt: { $gte: /* @__PURE__ */ new Date(`${cycle.start}T00:00:00Z`) } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } } } }
      ]);
      const usedDays = new Set(rows.map((row) => row._id));
      idleDays = dates.filter((date) => date !== today && !usedDays.has(date)).length;
    }
    const idle = idleDays * dailyQuota(billing, today);
    push(keyId, `Ciclo atual (desde ${cycle.start.slice(8, 10)}/${cycle.start.slice(5, 7)}): ${idleDays} dia(s) sem uso, ociosidade de ${money(idle, billing.currency)} (n\xE3o atribu\xEDda a nenhum agente).`);
  }
  return notices;
}

export { keyBillingNotices };
