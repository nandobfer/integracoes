/** Contadores e histogramas no formato texto do Prometheus, com o total de séries limitado por processo. */
export type MetricLabels = Record<string, string>;
interface Series {
    labels: MetricLabels;
    value: number;
    /** Histograma: contagem por faixa (não cumulativa; a última é a sem limite). */
    buckets?: number[];
}
export interface MetricFamily {
    type: "counter" | "histogram";
    help?: string;
    limits?: readonly number[];
    series: Map<string, Series>;
}
export interface MetricsState {
    families: Map<string, MetricFamily>;
    seriesCount: number;
    /** Séries aceitas neste processo. */
    maxSeries: number;
    /** Medições sem série por causa do limite. */
    limited: number;
}
export declare const createMetricsState: (maxSeries: number) => MetricsState;
export declare function metricFamily(state: MetricsState, name: string, definition: Pick<MetricFamily, "type" | "help" | "limits">): MetricFamily;
/** Publica a série em zero antes da primeira medição. */
export declare function initSeries(state: MetricsState, family: MetricFamily, labels: MetricLabels): void;
export declare function incrementCounter(state: MetricsState, family: MetricFamily, labels: MetricLabels, amount?: number): void;
export declare function observeHistogram(state: MetricsState, family: MetricFamily, labels: MetricLabels, seconds: number): void;
export declare function renderMetricFamilies(state: MetricsState): string[];
export {};
