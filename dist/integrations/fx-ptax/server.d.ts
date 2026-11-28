import type { Model } from "mongoose";
import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type IFxRateDaily } from "./model";
import { type PtaxQuote } from "./ptax";
/**
 * Servidor da PTAX: cotação de venda do Banco Central gravada por dia corrido em `fx_rates_daily`. A rotina
 * `fx-ptax-daily` preenche os dias que faltam; a leitura só lê o banco e, se faltar algum dia, pede o preenchimento em
 * segundo plano. O app injeta o aviso às telas (`onRatesUpdated`) e, se quiser, outro modelo (`model`).
 */
export { FxRateDaily, type IFxRateDaily } from "./model";
export interface FxPtaxServerOptions {
    /** Avisa as telas que novas cotações foram gravadas (ex.: evento de tempo real do app). */
    onRatesUpdated?: () => Promise<void> | void;
    /** Modelo das cotações (padrão: o `FxRateDaily` da biblioteca, coleção `fx_rates_daily`). */
    model?: () => Model<IFxRateDaily>;
}
/** Liga os ganchos do app (mescla com os já configurados). */
export declare function configureFxPtax(next: FxPtaxServerOptions): void;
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
export declare function requestFxBackfill(missing: string[]): void;
/** Rotina `fx-ptax-daily`: grava os últimos dias que faltam (e o de hoje, quando a PTAX já saiu). */
export declare function runFxPtaxRoutine(): Promise<string>;
/** Teste de conexão: lê a PTAX dos últimos 10 dias. */
export declare const testFxPtax: IntegrationTester;
/** Adaptador de servidor (teste de conexão); a rotina `fx-ptax-daily` é declarada pelo app nos Crons. */
export declare function fxPtaxServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind"> & FxPtaxServerOptions): IntegrationServerAdapter;
