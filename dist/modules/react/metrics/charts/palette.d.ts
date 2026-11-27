/** Paleta dos gráficos: só variáveis do tema (nunca cor fixa no código). */
export declare const CHART_COLORS: readonly ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
export declare function colorAt(index: number): string;
/**
 * Cores das linhas das métricas (`MultiLineChart`), na ordem de maior contraste no fundo escuro: os
 * dois roxos (`--chart-1` e `--chart-2`) ficam nas pontas, longe um do outro.
 */
export declare const LINE_SERIES_COLORS: readonly ["var(--chart-2)", "var(--chart-3)", "var(--chart-6)", "var(--chart-4)", "var(--chart-5)", "var(--chart-7)", "var(--chart-8)", "var(--chart-9)", "var(--chart-10)", "var(--chart-1)"];
/** Traços das linhas: cheio até a 10ª série; depois, a cor se repete com outro tracejado. */
export declare const LINE_SERIES_DASHES: readonly [undefined, "6 3", "2 3"];
export interface LineSeriesStyle {
    color: string;
    dash: string | undefined;
}
/** Cor e traço da série pela posição na lista completa do gráfico (não muda ao marcar/desmarcar). */
export declare function lineStyleAt(index: number): LineSeriesStyle;
/** Traço de uma série com cor por significado (OPE-141, porte do MT-40 do my-tasks). */
export type SeriesDash = "solid" | "dashed" | "dotted";
export declare function dashPattern(dash: SeriesDash | null | undefined): string | undefined;
/**
 * Tons por significado (tokens de `globals.css`): positivo (verde, azul), informativo (roxo da
 * primária, rosa, branco/cinza-claro) e negativo por criticidade (vermelho, laranja, amarelo).
 */
export declare const SEMANTIC_COLORS: {
    readonly green: "var(--chart-positive-1)";
    readonly blue: "var(--chart-positive-2)";
    readonly purple: "var(--chart-info-1)";
    readonly pink: "var(--chart-info-2)";
    readonly white: "var(--chart-info-3)";
    readonly red: "var(--chart-negative-1)";
    readonly orange: "var(--chart-negative-2)";
    readonly yellow: "var(--chart-negative-3)";
};
export type SemanticTone = keyof typeof SEMANTIC_COLORS;
/** Barras e somas de uma medida só (uso, ferramentas, tags, etapas, tokens): roxo contínuo. */
export declare const SINGLE_MEASURE_COLOR: "var(--chart-info-1)";
