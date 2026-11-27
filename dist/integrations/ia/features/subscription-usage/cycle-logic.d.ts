import type { CycleChartDto } from "./types";
/**
 * Regras compartilhadas das assinaturas lidas por ciclo (OpenCode Go, OPE-167; Command Code, OPE-190), módulo PURO:
 * percentual do medidor, previsão linear, ciclos, eixos e o desenho do gráfico de um ciclo. Dias são baldes UTC
 * (`YYYY-MM-DD`).
 */
export declare const DAY_MS = 86400000;
export declare const roundTo: (value: number, digits?: number) => number;
export declare function utcDateKey(ms: number): string;
export declare function dayStartMs(key: string): number;
export declare function addDaysKey(key: string, days: number): string;
/** Dias de `from` a `to` (inclusive); vazio quando `from > to`. */
export declare function dateKeysBetween(from: string, to: string): string[];
/** Fração do dia UTC já decorrida no instante (0 a 1). */
export declare function dayFraction(ms: number): number;
/** Percentual exato do medidor (`usado / limite × 100`). */
export declare function meterRatio(used: number, limit: number): number;
/** Percentual com uma casa, truncado (o Console mostra o inteiro truncado: 43,90 → 43). */
export declare function meterPercent(used: number, limit: number): number;
export interface CycleForecast {
    dailyAverage: number | null;
    projectedPercent: number | null;
    crossesAtMs: number | null;
    limitReached: boolean;
}
/**
 * Previsão linear do ciclo: `% previsto = % usado × (fim − início) / (agora − início)`, cruzamento em
 * `início + (agora − início) × 100 / % usado` e média `% usado × 24 h / (agora − início)`. Sem previsão
 * com menos de 1 dia de ciclo ou com o mês em 100%.
 */
export declare function cycleForecast({ startMs, endMs, nowMs, percent }: {
    startMs: number;
    endMs: number;
    nowMs: number;
    percent: number;
}): CycleForecast;
/** Mesmo dia/hora `months` meses antes, em UTC (dia limitado ao fim do mês). */
export declare function subUtcMonths(ms: number, months: number): number;
export interface UsageCycle {
    startMs: number;
    endMs: number;
    current: boolean;
}
/**
 * Ciclo exibido no gráfico (decisão do dono, 17/11/2026: um ciclo por vez, sem acumular entre ciclos): o atual
 * quando o fim do filtro alcança o início dele (o padrão "Último mês" termina hoje); senão o ciclo anterior que
 * contém o fim do filtro, deduzido voltando mês a mês a partir do início do ciclo atual.
 */
export declare function cycleFor(current: {
    startMs: number;
    endMs: number;
}, toMs: number): UsageCycle;
/** Dias UTC que o ciclo toca até `untilMs`. */
export declare function cycleDayKeys(cycle: UsageCycle, untilMs: number): string[];
export interface CycleDayValue {
    /** Pontos percentuais do dia; `null` sem dados. */
    percent: number | null;
    partial: boolean;
    /** Soma de assinaturas em que alguma ficou sem dados no dia (contou 0). */
    incomplete?: boolean;
}
export interface CycleChartInput {
    cycle: UsageCycle;
    nowMs: number;
    days: ReadonlyMap<string, CycleDayValue>;
    /** % exato do medidor mensal (ponta de hoje no ciclo atual). */
    monthRatio: number;
    forecast: CycleForecast;
    historyFrom: string;
}
/**
 * Teto do eixo Y: o próximo múltiplo de 10 estritamente acima do maior valor do gráfico (uso e previsão), no
 * mínimo 110% — 113% → 120%, 120% → 130%, 96% → 110%. Fica sempre acima do maior ponto, para o círculo e o
 * rótulo do fim da previsão não saírem do domínio.
 */
export declare function cycleYMax(values: readonly number[]): number;
/**
 * Marcas do eixo Y: múltiplos do menor passo (50, 100, 200, 500, 1000…) que deixe no máximo 6 marcas, com o 100%
 * (teto) e o próprio topo como última marca — 0, 50, 100, 120 até a previsão crescer; 0, 100, 200, 300, 400, 490.
 */
export declare function cycleYTicks(yMax: number): number[];
/**
 * Gráfico de UM ciclo, no desenho do Console do OpenCode Go: a linha nasce em 0% no início do ciclo, ganha um
 * ponto no fim de cada dia UTC (o primeiro e o último dia pró-rateados pelos horários de início e fim) e, no ciclo
 * atual, termina em "agora" com o valor exato do medidor. A previsão é a reta de "agora" até a renovação, com um
 * ponto no fim de cada dia (`dayForecast` = a parte da previsão que cai no dia); o teto é fixo em 100%. Dia sem
 * dados quebra a linha e conta 0.
 */
export declare function buildCycleChart(input: CycleChartInput): CycleChartDto;
/** "05/12 às 09:15" no fuso de São Paulo (dica da renovação e dos resets). */
export declare function formatUsageDateTime(iso: string): string;
/** "1 dez" no fuso de São Paulo (cabeçalho e rótulo do cruzamento, como "Dec 1" no Console). */
export declare function formatUsageDate(iso: string): string;
/** Rótulo da faixa de datas do eixo: "5 NOV" no fuso de São Paulo. */
export declare function axisDateLabel(ms: number): string;
/** Data completa do tooltip: "16/11/2026" no fuso de São Paulo. */
export declare function formatUsageFullDate(ms: number): string;
/**
 * Marcas da faixa de datas (como no Console): início, ⅓ e ⅔ do ciclo, o cruzamento com o teto (destacado) e o
 * fim. Marca a menos de 3 dias de outra mais importante (início, fim, cruzamento) sai, para não encavalar.
 */
export declare function cycleAxisTicks(startMs: number, endMs: number, crossingMs: number | null): {
    t: number;
    highlight: boolean;
}[];
/** Percentual em pt-BR com uma casa ("43,9%"). */
export declare function formatUsagePercent(value: number, digits?: number): string;
/** Valor em US$ ("US$ 44,53"). */
export declare function formatUsageUsd(value: number): string;
/** Leitura antiga demais (a rotina relê a cada 5 min). */
export declare function isUsageStale(checkedAt: string, nowMs: number, staleAfterMs: number): boolean;
/** Trecho final da linha de status do cabeçalho: limite atingido, data em que o ritmo atual atinge o teto ou o % previsto. */
export declare function usageStatusLine(data: {
    limitReached: boolean;
    forecast: {
        crossesAt: string | null;
        projectedPercent: number | null;
    } | null;
}): {
    text: string;
    tone: "warning" | "destructive" | "muted";
} | null;
