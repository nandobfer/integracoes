import { PtaxQuote } from '../../../ai/ptax-parse.js';

/** Cotações dos dias úteis de um período (lança com a causa real). */
declare function fetchPtaxPeriod(from: string, to: string, signal?: AbortSignal): Promise<PtaxQuote[]>;
/**
 * Preenche os dias de `from` a `to` (inclusive). Hoje só é gravado com a cotação do próprio dia (a PTAX sai à tarde);
 * fim de semana e feriado passados herdam o último dia útil. Devolve quantos dias foram gravados.
 */
declare function fillFxRates(from: string, to: string, signal?: AbortSignal): Promise<number>;
/** Cotações gravadas do período (`AAAA-MM-DD` → R$ por US$); hoje sem cotação herda a última conhecida (sem gravar). */
declare function loadFxRates(from: string, to: string): Promise<{
    rates: Map<string, number>;
    missing: string[];
}>;
/** Preenche em segundo plano os dias que faltaram numa leitura e avisa as telas. */
declare function requestFxBackfill(missing: readonly string[]): void;
/** Rotina `fx-ptax-daily`: grava os últimos dias que faltam (e o de hoje, quando a PTAX já saiu). */
declare function runFxPtaxRoutine(): Promise<string>;

export { fetchPtaxPeriod, fillFxRates, loadFxRates, requestFxBackfill, runFxPtaxRoutine };
