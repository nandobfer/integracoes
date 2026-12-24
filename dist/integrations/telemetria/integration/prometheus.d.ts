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
/** Família de métricas declarada no código do app (nunca vinda da tela). */
export interface PrometheusFamily {
    /** Nome da série consultada (ex.: `http_requests_total` ou `..._bucket`). */
    metric: string;
    /** Labels mantidas na soma. */
    by?: readonly string[];
    /** Valores exatos exigidos. */
    match?: Readonly<Record<string, string>>;
}
/** `stepMs` divide o intervalo em janelas iguais; sem ele, o intervalo inteiro é uma janela. */
export interface PrometheusWindows extends PrometheusRange {
    stepMs?: number;
}
export interface PrometheusSample {
    labels: Record<string, string>;
    /** Fim da janela, em epoch (ms). */
    endAt: number;
    value: number;
}
/** Rótulo de uma métrica, sem os do alvo (`project`, `environment`, `job` e `instance`) nem o `le` das faixas. */
export interface PrometheusMetricLabel {
    name: string;
    /** Em ordem alfabética, até `PROMETHEUS_LABEL_VALUES_LIMIT`. */
    values: string[];
    /** Há mais valores do que os devolvidos. */
    truncated: boolean;
}
/**
 * Métrica acumulada que o projeto expõe. Um histograma aparece com o nome-base (as faixas em `limits`, em segundos), e também
 * como contador (`_count`) e soma (`_sum`).
 */
export interface PrometheusMetric {
    name: string;
    type: "counter" | "sum" | "histogram";
    help: string | null;
    labels: PrometheusMetricLabel[];
    limits: number[] | null;
}
export interface PrometheusMetrics {
    metrics: PrometheusMetric[];
    /** O projeto expõe mais séries do que o limite da leitura: a lista está incompleta. */
    truncated: boolean;
}
export declare const PROMETHEUS_LABEL_VALUES_LIMIT = 200;
export interface PrometheusReader {
    /** Alvos com a etiqueta `project`. */
    targets(signal?: AbortSignal): Promise<PrometheusTarget[]>;
    /** `null` quando o projeto ainda não publica a métrica do SDK nesse ambiente. */
    collectionEnabled(scope: PrometheusScope, signal?: AbortSignal): Promise<boolean | null>;
    operations(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusOperation[]>;
    /** Operações do navegador. Use um intervalo com um só build no servidor: a idade é relativa a ele. */
    operationsByReleaseAge(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusReleaseOperation[]>;
    /** Aumento estimado de uma família por janela. Só devolve janelas com amostras: ausência não é zero. */
    increase(scope: PrometheusScope, family: PrometheusFamily, windows: PrometheusWindows, signal?: AbortSignal): Promise<PrometheusSample[]>;
    /** Fração de cada janela em que o alvo respondeu à coleta (0 a 1). Janela sem resposta não aparece. */
    coverage(scope: PrometheusScope, windows: PrometheusWindows, signal?: AbortSignal): Promise<{
        endAt: number;
        ratio: number;
    }[]>;
    /** Métricas acumuladas que o projeto expôs nas últimas 24 h, com labels e faixas. Medidores ficam fora. */
    metrics(scope: PrometheusScope, signal?: AbortSignal): Promise<PrometheusMetrics>;
    /** Fração das medições do SDK que foi gravada em cada janela (0 a 1). Janela sem a métrica não aparece. */
    sampleRatio(scope: PrometheusScope, windows: PrometheusWindows, signal?: AbortSignal): Promise<{
        endAt: number;
        ratio: number;
    }[]>;
    /** Início dos dados guardados; `null` se o Prometheus não coleta as próprias métricas. */
    oldestSampleAt(signal?: AbortSignal): Promise<number | null>;
}
export declare function prometheusReader(baseUrl: string | undefined): PrometheusReader;
