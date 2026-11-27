/**
 * Faixas de uso das barras de consumo (quota do OpenCode e recursos do servidor): verde abaixo de 60%,
 * amarelo de 60% a 84% e vermelho a partir de 85%. Módulo puro, usado no servidor e na tela.
 */
type UsageLevel = "ok" | "warning" | "critical";
declare const USAGE_WARNING_PERCENT = 60;
declare const USAGE_CRITICAL_PERCENT = 85;
/** A partir daqui a barra vermelha pulsa (desligado com movimento reduzido). */
declare const USAGE_PULSE_PERCENT = 95;
declare function usageLevel(percent: number): UsageLevel;
/** Pior faixa entre as informadas; `null` sem nenhuma. */
declare function worstUsageLevel(levels: Iterable<UsageLevel>): UsageLevel | null;
/** Cores por faixa (tokens do tema): barra, texto e a bolinha de status. */
declare const USAGE_LEVEL_CLASSES: Readonly<Record<UsageLevel, {
    bar: string;
    text: string;
    dot: string;
}>>;
/** Bolinha sem dado confiável (carregando, erro, desatualizado). */
declare const USAGE_UNKNOWN_DOT_CLASS = "bg-muted-foreground";

export { USAGE_CRITICAL_PERCENT, USAGE_LEVEL_CLASSES, USAGE_PULSE_PERCENT, USAGE_UNKNOWN_DOT_CLASS, USAGE_WARNING_PERCENT, type UsageLevel, usageLevel, worstUsageLevel };
