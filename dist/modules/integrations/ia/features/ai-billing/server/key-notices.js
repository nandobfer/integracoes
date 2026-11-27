import { hasSubscriptionApi } from '../../../../../../chunk-TJ4CPUSJ.js';
import { cycleFor, dailyQuota } from '../../../../../../chunk-GSQENDXZ.js';
import { AiSubscriptionDay } from '../../../../../../chunk-2EQCHWLC.js';
import { creditsStartOf, creditsStateAt, autoExhaustionAt } from '../../../../../../chunk-LDRORQ4E.js';
import { utcDateKey, brasiliaDateKey, formatUsd, formatBrl } from '../../../../../../chunk-AS4KNQIQ.js';
import { billingOf } from '../../../../../../chunk-XAXA7BD6.js';
import { AiConsumption } from '../../../../../../chunk-72QF4BMD.js';
import { aiAppName } from '../../../../../../chunk-YQHT55KH.js';
import { dbConnect } from '../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../chunk-2TOXMUPB.js';

// src/integrations/ia/features/ai-billing/server/key-notices.ts
var DAY_MS = 864e5;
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
    for (let ms = Date.parse(`${cycle.start}T00:00:00Z`); ms <= Date.parse(`${today}T00:00:00Z`); ms += DAY_MS) dates.push(utcDateKey(new Date(ms)));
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
