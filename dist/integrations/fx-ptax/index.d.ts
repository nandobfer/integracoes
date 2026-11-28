import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Cotação do dólar (PTAX)" (subpath `/fx-ptax`) — parte PURA: a definição, os valores e a leitura da
 * resposta do Banco Central. A busca, a gravação por dia corrido em `fx_rates_daily` e a rotina ficam em `./server`.
 */
export * from "./ptax";
export declare const FX_PTAX_INTEGRATION_ID = "fx_ptax";
export declare const FX_PTAX_DEFAULT_URL = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata";
/** Rotina interna que grava os dias que faltam (declarada pelo app na integração Crons). */
export declare const FX_PTAX_JOB_ID = "fx-ptax-daily";
export interface FxPtaxValues {
    baseUrl: string;
    [key: string]: unknown;
}
export declare function fxPtaxIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
