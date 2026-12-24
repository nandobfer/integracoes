import { type IntegrationServerAdapter } from "../../../server/adapter";
import { type IntegrationTester } from "../../../server/tester";
import { type UmamiAccess } from "./umami";
import { type TelemetriaValues } from "./index";
/** Servidor do adaptador da central: leitores das fontes e teste de conexão. */
export { PROMETHEUS_LABEL_VALUES_LIMIT, prometheusReader, type PrometheusFamily, type PrometheusMetric, type PrometheusMetricLabel, type PrometheusMetrics, type PrometheusOperation, type PrometheusRange, type PrometheusReader, type PrometheusReleaseOperation, type PrometheusSample, type PrometheusScope, type PrometheusTarget, type PrometheusWindows } from "./prometheus";
export { TelemetrySourceError, type TelemetrySourceFailure } from "./source-error";
export { umamiReader, type UmamiAccess, type UmamiReader, type UmamiSeriesPoint, type UmamiSeriesRange, type UmamiWebsite } from "./umami";
export declare const umamiAccessOf: (values: Partial<TelemetriaValues>) => UmamiAccess;
/** Lê o Prometheus e o Umami com a configuração salva. Umami sem credencial é restrição, não falha. */
export declare const testTelemetria: IntegrationTester;
export declare function telemetriaServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
