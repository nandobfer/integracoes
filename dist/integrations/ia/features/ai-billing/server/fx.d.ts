import { type PtaxQuote } from "../../../ai/ptax-parse";
/** Cotações dos dias úteis de um período (lança com a causa real). */
export declare function fetchPtaxPeriod(from: string, to: string, signal?: AbortSignal): Promise<PtaxQuote[]>;
/**
 * Preenche os dias de `from` a `to` (inclusive). Hoje só é gravado com a cotação do próprio dia (a PTAX sai à tarde);
 * fim de semana e feriado passados herdam o último dia útil. Devolve quantos dias foram gravados.
 */
export declare function fillFxRates(from: string, to: string, signal?: AbortSignal): Promise<number>;
/** Cotações gravadas do período (`AAAA-MM-DD` → R$ por US$); hoje sem cotação herda a última conhecida (sem gravar). */
export declare function loadFxRates(from: string, to: string): Promise<{
    rates: Map<string, number>;
    missing: string[];
}>;
/** Preenche em segundo plano os dias que faltaram numa leitura e avisa as telas. */
export declare function requestFxBackfill(missing: readonly string[]): void;
/** Rotina `fx-ptax-daily`: grava os últimos dias que faltam (e o de hoje, quando a PTAX já saiu). */
export declare function runFxPtaxRoutine(): Promise<string>;
