/**
 * PTAX do Banco Central (módulo PURO). `CotacaoDolarPeriodo` (API Olinda, OData) devolve
 * `{ value: [{ cotacaoCompra, cotacaoVenda, dataHoraCotacao: "AAAA-MM-DD HH:MM:SS.ffffff" }] }`, um item por dia útil
 * (conferido em 26/11/2026). Usamos a cotação de VENDA; fim de semana e feriado herdam o último dia útil anterior.
 */
export interface PtaxQuote {
    /** Dia útil da cotação (`AAAA-MM-DD`). */
    date: string;
    usdBrl: number;
}
/** Data `MM-DD-AAAA` que a API Olinda espera. */
export declare function olindaDate(dateKey: string): string;
/** URL do período (as aspas simples fazem parte do parâmetro OData). */
export declare function ptaxPeriodUrl(baseUrl: string, from: string, to: string): string;
/** Cotações do corpo; com mais de um boletim no dia, vale o último (fechamento). */
export declare function parsePtaxPeriod(body: unknown): PtaxQuote[];
export declare function addDays(dateKey: string, days: number): string;
export declare function dateKeysBetween(from: string, to: string): string[];
/**
 * Cotação de cada dia corrido de `from` a `to`: o dia útil herda a própria; os demais, a do último dia útil anterior
 * (`seed` = última conhecida antes de `from`). Dia sem cotação anterior conhecida fica de fora.
 */
export declare function fillCalendarRates(quotes: readonly PtaxQuote[], from: string, to: string, seed?: PtaxQuote | null): {
    date: string;
    usdBrl: number;
    quotedDate: string;
}[];
/** Dia `AAAA-MM-DD` no calendário de Brasília (o da PTAX). */
export declare function brasiliaDateKey(at: Date): string;
