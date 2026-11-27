/**
 * Faixas de uso das barras de consumo (quota do OpenCode e recursos do servidor): verde abaixo de 60%,
 * amarelo de 60% a 84% e vermelho a partir de 85%. Módulo puro, usado no servidor e na tela.
 */
export type UsageLevel = "ok" | "warning" | "critical";
export declare const USAGE_WARNING_PERCENT = 60;
export declare const USAGE_CRITICAL_PERCENT = 85;
/** A partir daqui a barra vermelha pulsa (desligado com movimento reduzido). */
export declare const USAGE_PULSE_PERCENT = 95;
export declare function usageLevel(percent: number): UsageLevel;
/** Pior faixa entre as informadas; `null` sem nenhuma. */
export declare function worstUsageLevel(levels: Iterable<UsageLevel>): UsageLevel | null;
/** Cores por faixa (tokens do tema): barra, texto e a bolinha de status. */
export declare const USAGE_LEVEL_CLASSES: Readonly<Record<UsageLevel, {
    bar: string;
    text: string;
    dot: string;
}>>;
/** Bolinha sem dado confiável (carregando, erro, desatualizado). */
export declare const USAGE_UNKNOWN_DOT_CLASS = "bg-muted-foreground";
