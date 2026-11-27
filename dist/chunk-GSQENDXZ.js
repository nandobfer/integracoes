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

export { cycleFor, dailyQuota, monthlyWithFees };
