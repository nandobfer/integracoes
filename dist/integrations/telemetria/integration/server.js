import { defineIntegrationServer } from "../../../server/adapter.js";
import { getIntegration } from "../../../server/config.js";
import { fail, warnResult } from "../../../server/tester.js";
import { prometheusReader } from "./prometheus.js";
import { TelemetrySourceError } from "./source-error.js";
import { umamiReader } from "./umami.js";
import { TELEMETRIA_INTEGRATION_ID } from "./index.js";
/** Servidor do adaptador da central: leitores das fontes e teste de conexão. */
export { PROMETHEUS_LABEL_VALUES_LIMIT, prometheusReader } from "./prometheus.js";
export { TelemetrySourceError } from "./source-error.js";
export { umamiReader } from "./umami.js";
export const umamiAccessOf = (values) => ({ url: values.umamiUrl, apiKey: values.umamiApiKey, username: values.umamiUsername, password: values.umamiPassword });
/** Lê o Prometheus e o Umami com a configuração salva. Umami sem credencial é restrição, não falha. */
export const testTelemetria = async ({ emit, signal }) => {
    const { values } = await getIntegration(TELEMETRIA_INTEGRATION_ID);
    const failures = [];
    const missing = [];
    const check = async (step, run) => {
        emit("step", step);
        try {
            emit("success", await run());
        }
        catch (error) {
            if (!(error instanceof TelemetrySourceError))
                throw error;
            const list = error.kind === "unconfigured" ? missing : failures;
            list.push(error.message);
            emit(error.kind === "unconfigured" ? "warn" : "error", error.message);
        }
    };
    await check("Lendo os alvos do Prometheus", async () => {
        const targets = await prometheusReader(values.prometheusUrl).targets(signal);
        return `Prometheus acessível: ${targets.filter((target) => target.up).length} de ${targets.length} projetos com coleta`;
    });
    await check(values.umamiApiKey ? "Lendo os sites do Umami com a chave de API" : "Lendo os sites do Umami com usuário e senha", async () => {
        const websites = await umamiReader(umamiAccessOf(values)).websites(signal);
        return `Umami acessível: ${websites.length} sites`;
    });
    if (failures.length > 0)
        fail(failures.join(". "));
    if (missing.length > 0)
        return warnResult(missing.join(". "));
    return "Prometheus e Umami acessíveis";
};
export function telemetriaServer(extension = {}) {
    return defineIntegrationServer({ id: TELEMETRIA_INTEGRATION_ID, tester: testTelemetria, ...extension });
}
