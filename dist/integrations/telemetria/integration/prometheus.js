import { z } from "zod";
import { TELEMETRY_OPERATION_METRIC } from "../catalog.js";
import { fetchSource, readJson, TelemetrySourceError } from "./source-error.js";
/** Leitor do Prometheus. Só consultas fixas: não existe caminho para uma expressão vinda da tela. */
const SOURCE = "o Prometheus";
const PROJECT = /^[a-z0-9-]{1,60}$/;
const targetsSchema = z.object({
    status: z.literal("success"),
    data: z.object({ activeTargets: z.array(z.object({ labels: z.record(z.string(), z.string()), health: z.string(), lastScrape: z.string().optional() })) }),
});
const vectorSchema = z.object({
    status: z.literal("success"),
    data: z.object({ resultType: z.literal("vector"), result: z.array(z.object({ metric: z.record(z.string(), z.string()), value: z.tuple([z.number(), z.string()]) })) }),
});
export function prometheusReader(baseUrl) {
    const base = baseUrl?.trim().replace(/\/+$/, "");
    async function get(path, schema, signal) {
        if (!base)
            throw new TelemetrySourceError("unconfigured", "Informe o endereço do Prometheus");
        const response = await fetchSource(SOURCE, `${base}${path}`, {}, signal);
        if (response.status === 401 || response.status === 403)
            throw new TelemetrySourceError("denied", "O Prometheus recusou o acesso");
        if (!response.ok)
            throw new TelemetrySourceError("transport", `O Prometheus respondeu com erro (HTTP ${response.status})`);
        const parsed = schema.safeParse(await readJson(SOURCE, response));
        if (!parsed.success)
            throw new TelemetrySourceError("transport", "O Prometheus respondeu num formato inesperado. Confira o endereço");
        return parsed.data;
    }
    async function vector(query, signal) {
        return (await get(`/api/v1/query?query=${encodeURIComponent(query)}`, vectorSchema, signal)).data.result;
    }
    const assertProject = (project) => {
        if (!PROJECT.test(project))
            throw new TelemetrySourceError("unconfigured", "Projeto inválido para a consulta");
        return project;
    };
    return {
        async targets(signal) {
            const { data } = await get("/api/v1/targets?state=active", targetsSchema, signal);
            return data.activeTargets
                .filter(({ labels }) => PROJECT.test(labels.project ?? ""))
                .map(({ labels, health, lastScrape }) => {
                const at = lastScrape ? Date.parse(lastScrape) : Number.NaN;
                // Sem coleta ainda, o Prometheus devolve o ano 1.
                return { project: labels.project, environment: labels.environment ?? null, instance: labels.instance ?? "", up: health === "up", lastScrapeAt: at > 0 ? new Date(at).toISOString() : null };
            });
        },
        async collectionEnabled(project, signal) {
            const [row] = await vector(`max(telemetry_collection_enabled{project="${assertProject(project)}"})`, signal);
            return row ? Number(row.value[1]) === 1 : null;
        },
        async operations(project, hours, signal) {
            const range = Math.min(24 * 15, Math.max(1, Math.round(hours)));
            const rows = await vector(`sum by (operation, outcome) (increase(${TELEMETRY_OPERATION_METRIC}_count{project="${assertProject(project)}"}[${range}h]))`, signal);
            return rows.map(({ metric, value }) => ({ operation: metric.operation ?? "", outcome: metric.outcome ?? "", count: Number(value[1]) })).filter((row) => row.operation && Number.isFinite(row.count));
        },
    };
}
