// src/integrations/ia/features/ai-billing/money.ts
var BRASILIA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
function brasiliaDateKey(at) {
  return BRASILIA.format(at);
}
function utcDateKey(at) {
  return at.toISOString().slice(0, 10);
}
var roundMoney = (value) => Math.round(value * 1e6) / 1e6;
var usd = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD", minimumFractionDigits: value !== 0 && Math.abs(value) < 1 ? 4 : 2, maximumFractionDigits: value !== 0 && Math.abs(value) < 1 ? 4 : 2 }).format(value);
var brl = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: value !== 0 && Math.abs(value) < 1 ? 4 : 2 }).format(value);
function formatUsd(value) {
  return typeof value === "number" && Number.isFinite(value) ? usd(value) : "\u2014";
}
function formatBrl(value) {
  return typeof value === "number" && Number.isFinite(value) ? brl(value) : "\u2014";
}
function formatMoneyPair(usdValue, brlValue) {
  if (typeof usdValue !== "number") return "\u2014";
  return typeof brlValue === "number" ? `${formatUsd(usdValue)} \xB7 ${formatBrl(brlValue)}` : formatUsd(usdValue);
}

export { brasiliaDateKey, formatBrl, formatMoneyPair, formatUsd, roundMoney, utcDateKey };
