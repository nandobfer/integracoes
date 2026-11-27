// src/integrations/ia/ai/ptax-parse.ts
function olindaDate(dateKey) {
  const [year, month, day] = dateKey.split("-");
  return `${month}-${day}-${year}`;
}
function ptaxPeriodUrl(baseUrl, from, to) {
  const base = baseUrl.replace(/\/+$/, "");
  return `${base}/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='${olindaDate(from)}'&@dataFinalCotacao='${olindaDate(to)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`;
}
function parsePtaxPeriod(body) {
  const items = body?.value;
  if (!Array.isArray(items)) throw new Error("Resposta da PTAX fora do formato esperado (sem a lista value)");
  const byDate = /* @__PURE__ */ new Map();
  for (const item of items) {
    const at = typeof item?.dataHoraCotacao === "string" ? item.dataHoraCotacao : null;
    const sell = typeof item?.cotacaoVenda === "number" && Number.isFinite(item.cotacaoVenda) && item.cotacaoVenda > 0 ? item.cotacaoVenda : null;
    if (!at || sell === null || !/^\d{4}-\d{2}-\d{2}/.test(at)) continue;
    const date = at.slice(0, 10);
    const previous = byDate.get(date);
    if (!previous || at > previous.at) byDate.set(date, { at, usdBrl: sell });
  }
  return [...byDate.entries()].map(([date, value]) => ({ date, usdBrl: value.usdBrl })).sort((a, b) => a.date.localeCompare(b.date));
}
var DAY_MS = 864e5;
function addDays(dateKey, days) {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
function dateKeysBetween(from, to) {
  const keys = [];
  for (let key = from; key <= to; key = addDays(key, 1)) keys.push(key);
  return keys;
}
function fillCalendarRates(quotes, from, to, seed = null) {
  const byDate = new Map(quotes.map((quote) => [quote.date, quote]));
  let last = seed ?? [...quotes].filter((quote) => quote.date < from).sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
  const rows = [];
  for (const date of dateKeysBetween(from, to)) {
    const own = byDate.get(date);
    if (own) last = own;
    if (last) rows.push({ date, usdBrl: last.usdBrl, quotedDate: last.date });
  }
  return rows;
}

export { addDays, dateKeysBetween, fillCalendarRates, olindaDate, parsePtaxPeriod, ptaxPeriodUrl };
