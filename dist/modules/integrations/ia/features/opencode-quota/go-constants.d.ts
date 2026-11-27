export { USAGE_DISPLAY_TIME_ZONE as GO_DISPLAY_TIME_ZONE } from '../subscription-usage/constants.js';

/**
 * Assinatura OpenCode Go (OPE-167): constantes da visão de consumo lida da API do Console (módulo PURO).
 * Independente do painel "Quota do OpenCode" (plugin do host).
 */
/** Evento em `private-app` quando os percentuais da assinatura mudam (payload `{ checkedAt }`). */
declare const OPENCODE_GO_USAGE_UPDATED_EVENT = "opencode-go-usage-updated";
declare const OPENCODE_GO_USAGE_QUERY_KEY = "opencode-go-usage";
/** Status lido há menos que isto é reaproveitado numa consulta da tela. */
declare const GO_STATUS_CACHE_MS = 60000;
/** Intervalo mínimo entre duas leituras forçadas pelo botão Atualizar. */
declare const GO_MIN_REFRESH_MS = 30000;
/** Dia cuja leitura falhou (429, Cloudflare, rede) não é reconsultado antes disto: evita repetir a rajada a cada leitura. */
declare const GO_FAILED_DAY_CACHE_MS = 90000;
/** Dias recentes (hoje e ontem) e o gasto real do ciclo ficam 10 min em memória. */
declare const GO_RECENT_DAY_CACHE_MS: number;
/** Dias fechados não mudam mais: ficam 6 h em memória. */
declare const GO_CLOSED_DAY_CACHE_MS: number;
/** Chamadas simultâneas ao Console ao montar a série diária. */
declare const GO_SERIES_CONCURRENCY = 5;
/** Leituras simultâneas do `go/status` quando "Todas as chaves" soma várias assinaturas (OPE-180). */
declare const GO_STATUS_CONCURRENCY = 4;
/**
 * Histórico que o Console devolve (dias UTC antes de hoje). A API anuncia ~40 dias; em 16/11/2026 a janela
 * observada ia de 05/10 a 16/11 (hoje − 42). Dia mais antigo volta vazio, sem erro: não é consultado e
 * conta como "sem dados".
 */
declare const GO_HISTORY_DAYS = 42;
/** Prazo de cada chamada ao Console. */
declare const GO_REQUEST_TIMEOUT_MS = 15000;
/** Sem leitura nova há mais que isto, a tela marca "Desatualizado" (3 ciclos da rotina de 5 min). */
declare const GO_STALE_AFTER_MS: number;
declare const GO_METER_LABELS: {
    readonly fiveHour: "5h";
    readonly week: "Semanal";
    readonly month: "Mensal";
};
type GoMeterId = keyof typeof GO_METER_LABELS;
declare const GO_METER_IDS: readonly ["fiveHour", "week", "month"];

export { GO_CLOSED_DAY_CACHE_MS, GO_FAILED_DAY_CACHE_MS, GO_HISTORY_DAYS, GO_METER_IDS, GO_METER_LABELS, GO_MIN_REFRESH_MS, GO_RECENT_DAY_CACHE_MS, GO_REQUEST_TIMEOUT_MS, GO_SERIES_CONCURRENCY, GO_STALE_AFTER_MS, GO_STATUS_CACHE_MS, GO_STATUS_CONCURRENCY, type GoMeterId, OPENCODE_GO_USAGE_QUERY_KEY, OPENCODE_GO_USAGE_UPDATED_EVENT };
