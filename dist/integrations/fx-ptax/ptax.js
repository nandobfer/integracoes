/**
 * PTAX do Banco Central (módulo PURO). `CotacaoDolarPeriodo` (API Olinda, OData) devolve
 * `{ value: [{ cotacaoCompra, cotacaoVenda, dataHoraCotacao: "AAAA-MM-DD HH:MM:SS.ffffff" }] }`, um item por dia útil
 * (conferido em 26/11/2026). Usamos a cotação de VENDA; fim de semana e feriado herdam o último dia útil anterior.
 */
/** Data `MM-DD-AAAA` que a API Olinda espera. */
export function olindaDate(dateKey) {
    const [year, month, day] = dateKey.split("-");
    return `${month}-${day}-${year}`;
}
/** URL do período (as aspas simples fazem parte do parâmetro OData). */
export function ptaxPeriodUrl(baseUrl, from, to) {
    const base = baseUrl.replace(/\/+$/, "");
    return `${base}/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='${olindaDate(from)}'&@dataFinalCotacao='${olindaDate(to)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`;
}
/** Cotações do corpo; com mais de um boletim no dia, vale o último (fechamento). */
export function parsePtaxPeriod(body) {
    const items = body?.value;
    if (!Array.isArray(items))
        throw new Error("Resposta da PTAX fora do formato esperado (sem a lista value)");
    const byDate = new Map();
    for (const item of items) {
        const at = typeof item?.dataHoraCotacao === "string" ? item.dataHoraCotacao : null;
        const sell = typeof item?.cotacaoVenda === "number" && Number.isFinite(item.cotacaoVenda) && item.cotacaoVenda > 0 ? item.cotacaoVenda : null;
        if (!at || sell === null || !/^\d{4}-\d{2}-\d{2}/.test(at))
            continue;
        const date = at.slice(0, 10);
        const previous = byDate.get(date);
        if (!previous || at > previous.at)
            byDate.set(date, { at, usdBrl: sell });
    }
    return [...byDate.entries()].map(([date, value]) => ({ date, usdBrl: value.usdBrl })).sort((a, b) => a.date.localeCompare(b.date));
}
const DAY_MS = 86_400_000;
export function addDays(dateKey, days) {
    return new Date(Date.parse(`${dateKey}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
export function dateKeysBetween(from, to) {
    const keys = [];
    for (let key = from; key <= to; key = addDays(key, 1))
        keys.push(key);
    return keys;
}
/**
 * Cotação de cada dia corrido de `from` a `to`: o dia útil herda a própria; os demais, a do último dia útil anterior
 * (`seed` = última conhecida antes de `from`). Dia sem cotação anterior conhecida fica de fora.
 */
export function fillCalendarRates(quotes, from, to, seed = null) {
    const byDate = new Map(quotes.map((quote) => [quote.date, quote]));
    let last = seed ?? [...quotes].filter((quote) => quote.date < from).sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
    const rows = [];
    for (const date of dateKeysBetween(from, to)) {
        const own = byDate.get(date);
        if (own)
            last = own;
        if (last)
            rows.push({ date, usdBrl: last.usdBrl, quotedDate: last.date });
    }
    return rows;
}
const BRASILIA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
/** Dia `AAAA-MM-DD` no calendário de Brasília (o da PTAX). */
export function brasiliaDateKey(at) {
    return BRASILIA.format(at);
}
