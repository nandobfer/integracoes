export interface PrometheusTarget {
    project: string;
    environment: string | null;
    /** Endereço coletado (`host:porta`). */
    instance: string;
    up: boolean;
    /** Última tentativa de coleta (ISO); `null` se ainda não houve. */
    lastScrapeAt: string | null;
}
export interface PrometheusOperation {
    operation: string;
    outcome: string;
    /** Aumento estimado no período. */
    count: number;
}
export interface PrometheusReader {
    /** Alvos com a etiqueta `project`. */
    targets(signal?: AbortSignal): Promise<PrometheusTarget[]>;
    /** `null` quando o projeto ainda não publica a métrica do SDK. */
    collectionEnabled(project: string, signal?: AbortSignal): Promise<boolean | null>;
    operations(project: string, hours: number, signal?: AbortSignal): Promise<PrometheusOperation[]>;
}
export declare function prometheusReader(baseUrl: string | undefined): PrometheusReader;
