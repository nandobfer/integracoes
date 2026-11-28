import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Cotação do dólar (PTAX)" (subpath `/fx-ptax`) — parte PURA: a definição, os valores e a leitura da
 * resposta do Banco Central. A busca, a gravação por dia corrido em `fx_rates_daily` e a rotina ficam em `./server`.
 */

export * from "./ptax"

export const FX_PTAX_INTEGRATION_ID = "fx_ptax"
export const FX_PTAX_DEFAULT_URL = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata"
/** Rotina interna que grava os dias que faltam (declarada pelo app na integração Crons). */
export const FX_PTAX_JOB_ID = "fx-ptax-daily"

export interface FxPtaxValues {
    baseUrl: string
    [key: string]: unknown
}

export function fxPtaxIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: FX_PTAX_INTEGRATION_ID,
        name: "Cotação do dólar (PTAX)",
        description: "PTAX de venda do Banco Central, gravada por dia, para os custos em R$",
        streamsDebugOverPusher: true,
        publicFields: [{ key: "baseUrl", label: "URL do serviço PTAX", description: "Serviço OData do Banco Central (Olinda)", kind: "url", defaultValue: FX_PTAX_DEFAULT_URL, placeholder: FX_PTAX_DEFAULT_URL, required: true }],
        secretFields: [],
        ...overrides,
    })
}
