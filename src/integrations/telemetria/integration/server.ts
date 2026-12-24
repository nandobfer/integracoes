import { defineIntegrationServer, type IntegrationServerAdapter } from "../../../server/adapter"
import { getIntegration } from "../../../server/config"
import { fail, warnResult, type IntegrationTester } from "../../../server/tester"
import { prometheusReader } from "./prometheus"
import { TelemetrySourceError } from "./source-error"
import { umamiReader, type UmamiAccess } from "./umami"
import { TELEMETRIA_INTEGRATION_ID, type TelemetriaValues } from "./index"

/** Servidor do adaptador da central: leitores das fontes e teste de conexão. */

export { PROMETHEUS_LABEL_VALUES_LIMIT, prometheusReader, type PrometheusFamily, type PrometheusMetric, type PrometheusMetricLabel, type PrometheusMetrics, type PrometheusOperation, type PrometheusRange, type PrometheusReader, type PrometheusReleaseOperation, type PrometheusSample, type PrometheusScope, type PrometheusTarget, type PrometheusWindows } from "./prometheus"
export { TelemetrySourceError, type TelemetrySourceFailure } from "./source-error"
export { umamiReader, type UmamiAccess, type UmamiReader, type UmamiSeriesPoint, type UmamiSeriesRange, type UmamiWebsite } from "./umami"

export const umamiAccessOf = (values: Partial<TelemetriaValues>): UmamiAccess => ({ url: values.umamiUrl, apiKey: values.umamiApiKey, username: values.umamiUsername, password: values.umamiPassword })

/** Lê o Prometheus e o Umami com a configuração salva. Umami sem credencial é restrição, não falha. */
export const testTelemetria: IntegrationTester = async ({ emit, signal }) => {
    const { values } = await getIntegration<TelemetriaValues>(TELEMETRIA_INTEGRATION_ID)
    const failures: string[] = []
    const missing: string[] = []

    const check = async (step: string, run: () => Promise<string>) => {
        emit("step", step)
        try {
            emit("success", await run())
        } catch (error) {
            if (!(error instanceof TelemetrySourceError)) throw error
            const list = error.kind === "unconfigured" ? missing : failures
            list.push(error.message)
            emit(error.kind === "unconfigured" ? "warn" : "error", error.message)
        }
    }

    await check("Lendo os alvos do Prometheus", async () => {
        const targets = await prometheusReader(values.prometheusUrl).targets(signal)
        return `Prometheus acessível: ${targets.filter((target) => target.up).length} de ${targets.length} projetos com coleta`
    })
    await check(values.umamiApiKey ? "Lendo os sites do Umami com a chave de API" : "Lendo os sites do Umami com usuário e senha", async () => {
        const websites = await umamiReader(umamiAccessOf(values)).websites(signal)
        return `Umami acessível: ${websites.length} sites`
    })

    if (failures.length > 0) fail(failures.join(". "))
    if (missing.length > 0) return warnResult(missing.join(". "))
    return "Prometheus e Umami acessíveis"
}

export function telemetriaServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: TELEMETRIA_INTEGRATION_ID, tester: testTelemetria, ...extension })
}
