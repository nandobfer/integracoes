/**
 * Assinatura Command Code (OPE-190): constantes da visão de consumo lida da API da CLI (`/alpha/*`), módulo PURO.
 */
/** Evento em `private-app` quando os percentuais da assinatura mudam (payload `{ checkedAt }`). */
declare const COMMAND_CODE_USAGE_UPDATED_EVENT = "command-code-usage-updated";
declare const COMMAND_CODE_USAGE_QUERY_KEY = "command-code-usage";
/** Leitura da conta (créditos, assinatura, totais do ciclo) mais nova que isto é reaproveitada numa consulta da tela. */
declare const CC_READ_CACHE_MS = 60000;
/** Intervalo mínimo entre duas leituras forçadas pelo botão Atualizar. */
declare const CC_MIN_REFRESH_MS = 30000;
/** Dia cuja leitura falhou não é reconsultado antes disto. */
declare const CC_FAILED_DAY_CACHE_MS = 90000;
/** Hoje fica 10 min em memória. */
declare const CC_RECENT_DAY_CACHE_MS: number;
/** Dias fechados não mudam mais: ficam 6 h em memória. */
declare const CC_CLOSED_DAY_CACHE_MS: number;
/** Leituras simultâneas de `usage/summary?since=` ao montar a série diária. */
declare const CC_SERIES_CONCURRENCY = 5;
/** Contas lidas ao mesmo tempo em "Todas as chaves". */
declare const CC_READ_CONCURRENCY = 4;
/** Prazo de cada chamada à API da CLI. */
declare const CC_REQUEST_TIMEOUT_MS = 15000;
/** Sem leitura nova há mais que isto, a tela marca "Desatualizado" (3 ciclos da rotina de 5 min). */
declare const CC_STALE_AFTER_MS: number;
declare const CC_METER_LABELS: {
    readonly fiveHour: "5h";
    readonly weekly: "Semanal";
    readonly month: "Mensal";
};
type CcMeterId = keyof typeof CC_METER_LABELS;
declare const CC_WINDOW_IDS: readonly ["fiveHour", "weekly"];

export { CC_CLOSED_DAY_CACHE_MS, CC_FAILED_DAY_CACHE_MS, CC_METER_LABELS, CC_MIN_REFRESH_MS, CC_READ_CACHE_MS, CC_READ_CONCURRENCY, CC_RECENT_DAY_CACHE_MS, CC_REQUEST_TIMEOUT_MS, CC_SERIES_CONCURRENCY, CC_STALE_AFTER_MS, CC_WINDOW_IDS, COMMAND_CODE_USAGE_QUERY_KEY, COMMAND_CODE_USAGE_UPDATED_EVENT, type CcMeterId };
