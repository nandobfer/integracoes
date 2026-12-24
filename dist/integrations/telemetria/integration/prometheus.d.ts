import { type TelemetryEnvironment } from "../catalog";
export interface PrometheusTarget {
    project: string;
    environment: string | null;
    /** Endereço coletado (`host:porta`). */
    instance: string;
    up: boolean;
    /** Última tentativa de coleta (ISO); `null` se ainda não houve. */
    lastScrapeAt: string | null;
}
/** Séries de um projeto num ambiente: o mesmo Prometheus pode coletar a produção e um teste do mesmo projeto. */
export interface PrometheusScope {
    project: string;
    /** Label `environment` do alvo. */
    environment: TelemetryEnvironment;
}
/** Intervalo consultado, em epoch (ms). */
export interface PrometheusRange {
    startAt: number;
    endAt: number;
}
export interface PrometheusOperation {
    operation: string;
    outcome: string;
    /** Aumento estimado no período. */
    count: number;
}
/** Contagem de uma operação do navegador pela idade da versão da página. */
export interface PrometheusReleaseOperation extends PrometheusOperation {
    /** Versões atrás do servidor (0 = a mesma); `null` = não identificada. */
    age: number | null;
}
export interface PrometheusReader {
    /** Alvos com a etiqueta `project`. */
    targets(signal?: AbortSignal): Promise<PrometheusTarget[]>;
    /** `null` quando o projeto ainda não publica a métrica do SDK nesse ambiente. */
    collectionEnabled(scope: PrometheusScope, signal?: AbortSignal): Promise<boolean | null>;
    operations(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusOperation[]>;
    /** Operações do navegador. Use um intervalo com um só build no servidor: a idade é relativa a ele. */
    operationsByReleaseAge(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusReleaseOperation[]>;
}
export declare function prometheusReader(baseUrl: string | undefined): PrometheusReader;
