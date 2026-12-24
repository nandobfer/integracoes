import { z } from "zod"
import { TELEMETRY_ENVIRONMENTS, TELEMETRY_OPERATION_METRIC, TELEMETRY_RELEASE_METRIC, type TelemetryEnvironment } from "../catalog"
import { fetchSource, readJson, TelemetrySourceError } from "./source-error"

/** Leitor do Prometheus. Só consultas fixas: não existe caminho para uma expressão vinda da tela. */

const SOURCE = "o Prometheus"
const PROJECT = /^[a-z0-9-]{1,60}$/
const MAX_RANGE_SECONDS = 15 * 86_400

export interface PrometheusTarget {
    project: string
    environment: string | null
    /** Endereço coletado (`host:porta`). */
    instance: string
    up: boolean
    /** Última tentativa de coleta (ISO); `null` se ainda não houve. */
    lastScrapeAt: string | null
}

/** Séries de um projeto num ambiente: o mesmo Prometheus pode coletar a produção e um teste do mesmo projeto. */
export interface PrometheusScope {
    project: string
    /** Label `environment` do alvo. */
    environment: TelemetryEnvironment
}

/** Intervalo consultado, em epoch (ms). */
export interface PrometheusRange {
    startAt: number
    endAt: number
}

export interface PrometheusOperation {
    operation: string
    outcome: string
    /** Aumento estimado no período. */
    count: number
}

/** Contagem de uma operação do navegador pela idade da versão da página. */
export interface PrometheusReleaseOperation extends PrometheusOperation {
    /** Versões atrás do servidor (0 = a mesma); `null` = não identificada. */
    age: number | null
}

const targetsSchema = z.object({
    status: z.literal("success"),
    data: z.object({ activeTargets: z.array(z.object({ labels: z.record(z.string(), z.string()), health: z.string(), lastScrape: z.string().optional() })) }),
})
const vectorSchema = z.object({
    status: z.literal("success"),
    data: z.object({ resultType: z.literal("vector"), result: z.array(z.object({ metric: z.record(z.string(), z.string()), value: z.tuple([z.number(), z.string()]) })) }),
})

export interface PrometheusReader {
    /** Alvos com a etiqueta `project`. */
    targets(signal?: AbortSignal): Promise<PrometheusTarget[]>
    /** `null` quando o projeto ainda não publica a métrica do SDK nesse ambiente. */
    collectionEnabled(scope: PrometheusScope, signal?: AbortSignal): Promise<boolean | null>
    operations(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusOperation[]>
    /** Operações do navegador. Use um intervalo com um só build no servidor: a idade é relativa a ele. */
    operationsByReleaseAge(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusReleaseOperation[]>
}

export function prometheusReader(baseUrl: string | undefined): PrometheusReader {
    const base = baseUrl?.trim().replace(/\/+$/, "")

    async function get<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
        if (!base) throw new TelemetrySourceError("unconfigured", "Informe o endereço do Prometheus")
        const response = await fetchSource(SOURCE, `${base}${path}`, {}, signal)
        if (response.status === 401 || response.status === 403) throw new TelemetrySourceError("denied", "O Prometheus recusou o acesso")
        if (!response.ok) throw new TelemetrySourceError("transport", `O Prometheus respondeu com erro (HTTP ${response.status})`)
        const parsed = schema.safeParse(await readJson(SOURCE, response))
        if (!parsed.success) throw new TelemetrySourceError("transport", "O Prometheus respondeu num formato inesperado. Confira o endereço")
        return parsed.data
    }

    async function vector(query: string, signal?: AbortSignal, at?: number) {
        const time = at === undefined ? "" : `&time=${at / 1000}`
        return (await get(`/api/v1/query?query=${encodeURIComponent(query)}${time}`, vectorSchema, signal)).data.result
    }

    const selector = ({ project, environment }: PrometheusScope) => {
        if (!PROJECT.test(project) || !TELEMETRY_ENVIRONMENTS.includes(environment)) throw new TelemetrySourceError("unconfigured", "Projeto ou ambiente inválido para a consulta")
        return `project="${project}",environment="${environment}"`
    }

    async function increases(metric: string, by: string, scope: PrometheusScope, { startAt, endAt }: PrometheusRange, signal?: AbortSignal) {
        const seconds = Math.min(MAX_RANGE_SECONDS, Math.max(1, Math.round((endAt - startAt) / 1000)))
        const rows = await vector(`sum by (${by}) (increase(${metric}{${selector(scope)}}[${seconds}s]))`, signal, endAt)
        return rows.map(({ metric: labels, value }) => ({ labels, operation: labels.operation ?? "", outcome: labels.outcome ?? "", count: Number(value[1]) })).filter((row) => row.operation && Number.isFinite(row.count))
    }

    return {
        async targets(signal) {
            const { data } = await get("/api/v1/targets?state=active", targetsSchema, signal)
            return data.activeTargets
                .filter(({ labels }) => PROJECT.test(labels.project ?? ""))
                .map(({ labels, health, lastScrape }) => {
                    const at = lastScrape ? Date.parse(lastScrape) : Number.NaN
                    // Sem coleta ainda, o Prometheus devolve o ano 1.
                    return { project: labels.project, environment: labels.environment ?? null, instance: labels.instance ?? "", up: health === "up", lastScrapeAt: at > 0 ? new Date(at).toISOString() : null }
                })
        },
        async collectionEnabled(scope, signal) {
            const [row] = await vector(`max(telemetry_collection_enabled{${selector(scope)}})`, signal)
            return row ? Number(row.value[1]) === 1 : null
        },
        async operations(scope, range, signal) {
            const rows = await increases(`${TELEMETRY_OPERATION_METRIC}_count`, "operation, outcome", scope, range, signal)
            return rows.map(({ operation, outcome, count }) => ({ operation, outcome, count }))
        },
        async operationsByReleaseAge(scope, range, signal) {
            const rows = await increases(TELEMETRY_RELEASE_METRIC, "operation, outcome, release_age", scope, range, signal)
            return rows.map(({ labels, operation, outcome, count }) => ({ operation, outcome, count, age: /^\d$/.test(labels.release_age ?? "") ? Number(labels.release_age) : null }))
        },
    }
}
