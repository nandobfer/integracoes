import type { CycleChartPointDto } from "../types";
/** Tooltip de um ponto: data (São Paulo) e, no trecho verde, uso do dia e acumulado; no amarelo, previsão do dia e acumulado previsto. */
export declare function CycleChartTooltip({ active, label, points }: {
    active?: boolean;
    label?: unknown;
    points: readonly CycleChartPointDto[];
}): import("react").JSX.Element | null;
