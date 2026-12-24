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

/** Família de métricas declarada no código do app (nunca vinda da tela). */
export interface PrometheusFamily {
    /** Nome da série consultada (ex.: `http_requests_total` ou `..._bucket`). */
    metric: string
    /** Labels mantidas na soma. */
    by?: readonly string[]
    /** Valores exatos exigidos. */
    match?: Readonly<Record<string, string>>
}

/** `stepMs` divide o intervalo em janelas iguais; sem ele, o intervalo inteiro é uma janela. */
export interface PrometheusWindows extends PrometheusRange {
    stepMs?: number
}

export interface PrometheusSample {
    labels: Record<string, string>
    /** Fim da janela, em epoch (ms). */
    endAt: number
    value: number
}

/** Rótulo de uma métrica, sem os do alvo (`project`, `environment`, `job` e `instance`) nem o `le` das faixas. */
export interface PrometheusMetricLabel {
    name: string
    /** Em ordem alfabética, até `PROMETHEUS_LABEL_VALUES_LIMIT`. */
    values: string[]
    /** Há mais valores do que os devolvidos. */
    truncated: boolean
}

/**
 * Métrica acumulada que o projeto expõe. Um histograma aparece com o nome-base (as faixas em `limits`, em segundos), e também
 * como contador (`_count`) e soma (`_sum`).
 */
export interface PrometheusMetric {
    name: string
    type: "counter" | "sum" | "histogram"
    help: string | null
    labels: PrometheusMetricLabel[]
    limits: number[] | null
}

export interface PrometheusMetrics {
    metrics: PrometheusMetric[]
    /** O projeto expõe mais séries do que o limite da leitura: a lista está incompleta. */
    truncated: boolean
}

export const PROMETHEUS_LABEL_VALUES_LIMIT = 200

const targetsSchema = z.object({
    status: z.literal("success"),
    data: z.object({ activeTargets: z.array(z.object({ labels: z.record(z.string(), z.string()), health: z.string(), lastScrape: z.string().optional() })) }),
})
const vectorSchema = z.object({
    status: z.literal("success"),
    data: z.object({ resultType: z.literal("vector"), result: z.array(z.object({ metric: z.record(z.string(), z.string()), value: z.tuple([z.number(), z.string()]) })) }),
})

const matrixSchema = z.object({
    status: z.literal("success"),
    data: z.object({ resultType: z.literal("matrix"), result: z.array(z.object({ metric: z.record(z.string(), z.string()), values: z.array(z.tuple([z.number(), z.string()])) })) }),
})

const seriesSchema = z.object({ status: z.literal("success"), data: z.array(z.record(z.string(), z.string())) })
const metadataSchema = z.object({ status: z.literal("success"), data: z.array(z.object({ metric: z.string(), type: z.string(), help: z.string().optional() })) })

const METRIC = /^[a-zA-Z_:][a-zA-Z0-9_:]{0,120}$/
const LABEL = /^[a-zA-Z_][a-zA-Z0-9_]{0,60}$/
const LABEL_VALUE = /^[A-Za-z0-9 _.:/-]{1,120}$/
const MAX_LABELS = 6
const MAX_WINDOWS = 400
const MIN_WINDOW_MS = 1_000
const COVERAGE_STEP_SECONDS = 60
const MAX_SERIES = 10_000
const SERIES_WINDOW_SECONDS = 86_400
const TARGET_LABELS = new Set(["__name__", "project", "environment", "job", "instance", "le"])
const SUFFIX = /_(total|bucket|sum|count)$/

/** Agrupa as séries por métrica. O tipo vem do nome da série; a métrica que o alvo declara como medidor fica fora. */
function metricsOf(series: readonly Record<string, string>[], metadata: readonly { metric: string; type: string; help?: string }[]): PrometheusMetric[] {
    const declared = new Map(metadata.map((item) => [item.metric, item]))
    const found = new Map<string, { type: PrometheusMetric["type"]; help: string | null; labels: Map<string, Set<string>>; limits: Set<number> }>()
    for (const labels of series) {
        const name = labels.__name__ ?? ""
        const suffix = SUFFIX.exec(name)?.[1]
        if (!suffix) continue
        const base = name.slice(0, -suffix.length - 1)
        // No formato OpenMetrics, a família do contador é declarada sem o `_total`.
        const family = declared.get(name) ?? declared.get(base)
        if (family?.type === "gauge") continue
        const key = suffix === "bucket" ? base : name
        let metric = found.get(key)
        if (!metric) found.set(key, (metric = { type: suffix === "bucket" ? "histogram" : suffix === "sum" ? "sum" : "counter", help: family?.help?.trim() || null, labels: new Map(), limits: new Set() }))
        if (suffix === "bucket" && Number.isFinite(Number(labels.le))) metric.limits.add(Number(labels.le))
        for (const [label, value] of Object.entries(labels)) if (!TARGET_LABELS.has(label)) metric.labels.set(label, (metric.labels.get(label) ?? new Set()).add(value))
    }
    return [...found]
        .map(([name, { type, help, labels, limits }]) => ({
            name,
            type,
            help,
            labels: [...labels].map(([label, values]) => ({ name: label, values: [...values].sort().slice(0, PROMETHEUS_LABEL_VALUES_LIMIT), truncated: values.size > PROMETHEUS_LABEL_VALUES_LIMIT })).sort((a, b) => a.name.localeCompare(b.name)),
            limits: type === "histogram" ? [...limits].sort((a, b) => a - b) : null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
}

export interface PrometheusReader {
    /** Alvos com a etiqueta `project`. */
    targets(signal?: AbortSignal): Promise<PrometheusTarget[]>
    /** `null` quando o projeto ainda não publica a métrica do SDK nesse ambiente. */
    collectionEnabled(scope: PrometheusScope, signal?: AbortSignal): Promise<boolean | null>
    operations(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusOperation[]>
    /** Operações do navegador. Use um intervalo com um só build no servidor: a idade é relativa a ele. */
    operationsByReleaseAge(scope: PrometheusScope, range: PrometheusRange, signal?: AbortSignal): Promise<PrometheusReleaseOperation[]>
    /** Aumento estimado de uma família por janela. Só devolve janelas com amostras: ausência não é zero. */
    increase(scope: PrometheusScope, family: PrometheusFamily, windows: PrometheusWindows, signal?: AbortSignal): Promise<PrometheusSample[]>
    /** Fração de cada janela em que o alvo respondeu à coleta (0 a 1). Janela sem resposta não aparece. */
    coverage(scope: PrometheusScope, windows: PrometheusWindows, signal?: AbortSignal): Promise<{ endAt: number; ratio: number }[]>
    /** Métricas acumuladas que o projeto expôs nas últimas 24 h, com labels e faixas. Medidores ficam fora. */
    metrics(scope: PrometheusScope, signal?: AbortSignal): Promise<PrometheusMetrics>
    /** Fração das medições do SDK que foi gravada em cada janela (0 a 1). Janela sem a métrica não aparece. */
    sampleRatio(scope: PrometheusScope, windows: PrometheusWindows, signal?: AbortSignal): Promise<{ endAt: number; ratio: number }[]>
    /** Início dos dados guardados; `null` se o Prometheus não coleta as próprias métricas. */
    oldestSampleAt(signal?: AbortSignal): Promise<number | null>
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

    /** Uma consulta por conjunto de janelas: instantânea para uma, `query_range` para várias. */
    async function perWindow(build: (seconds: number) => string, { startAt, endAt, stepMs = endAt - startAt }: PrometheusWindows, signal?: AbortSignal): Promise<PrometheusSample[]> {
        const windows = (endAt - startAt) / stepMs
        if (!(stepMs >= MIN_WINDOW_MS) || stepMs > MAX_RANGE_SECONDS * 1000 || !Number.isInteger(windows) || windows < 1 || windows > MAX_WINDOWS) throw new TelemetrySourceError("unconfigured", "Intervalo inválido para a consulta")
        const query = build(Math.round(stepMs / 1000))
        const samples =
            windows === 1
                ? (await vector(query, signal, endAt)).map(({ metric, value }) => ({ labels: metric, values: [value] }))
                : (await get(`/api/v1/query_range?query=${encodeURIComponent(query)}&start=${(startAt + stepMs) / 1000}&end=${endAt / 1000}&step=${stepMs / 1000}`, matrixSchema, signal)).data.result.map(({ metric, values }) => ({ labels: metric, values }))
        return samples.flatMap(({ labels, values }) => values.map(([at, value]) => ({ labels, endAt: Math.round(at * 1000), value: Number(value) }))).filter(({ value }) => Number.isFinite(value))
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
        async increase(scope, { metric, by = [], match = {} }, windows, signal) {
            const filters = Object.entries(match)
            const valid = METRIC.test(metric) && [...by, ...filters.map(([label]) => label)].every((label) => LABEL.test(label)) && filters.every(([, value]) => LABEL_VALUE.test(value))
            if (!valid || by.length > MAX_LABELS || filters.length > MAX_LABELS) throw new TelemetrySourceError("unconfigured", "Métrica inválida para a consulta")
            const labels = [selector(scope), ...filters.map(([label, value]) => `${label}="${value}"`)].join(",")
            return perWindow((seconds) => `sum by (${by.join(", ")}) (increase(${metric}{${labels}}[${seconds}s]))`, windows, signal)
        },
        async coverage(scope, windows, signal) {
            const up = `(max(up{${selector(scope)}}) == 1)`
            const expected = Math.max(1, (windows.stepMs ?? windows.endAt - windows.startAt) / 1000 / COVERAGE_STEP_SECONDS)
            const samples = await perWindow((seconds) => `count_over_time(${up}[${Math.max(seconds, COVERAGE_STEP_SECONDS)}s:${COVERAGE_STEP_SECONDS}s])`, windows, signal)
            return samples.map(({ endAt, value }) => ({ endAt, ratio: Math.min(1, value / expected) }))
        },
        async metrics(scope, signal) {
            const filter = selector(scope)
            const match = encodeURIComponent(`{${filter},__name__=~".+_(total|bucket|sum|count)"}`)
            const start = Math.floor(Date.now() / 1000) - SERIES_WINDOW_SECONDS
            const [series, metadata] = await Promise.all([
                // Uma a mais do que o limite: é assim que se sabe que faltou.
                get(`/api/v1/series?match[]=${match}&start=${start}&limit=${MAX_SERIES + 1}`, seriesSchema, signal),
                get(`/api/v1/targets/metadata?match_target=${encodeURIComponent(`{${filter}}`)}`, metadataSchema, signal),
            ])
            return { metrics: metricsOf(series.data.slice(0, MAX_SERIES), metadata.data), truncated: series.data.length > MAX_SERIES }
        },
        async sampleRatio(scope, windows, signal) {
            const samples = await perWindow((seconds) => `avg(avg_over_time(telemetry_sample_ratio{${selector(scope)}}[${seconds}s]))`, windows, signal)
            return samples.map(({ endAt, value }) => ({ endAt, ratio: Math.min(1, Math.max(0, value)) }))
        },
        async oldestSampleAt(signal) {
            const [row] = await vector("min(prometheus_tsdb_lowest_timestamp_seconds)", signal)
            const seconds = Number(row?.value[1])
            return seconds > 0 ? Math.round(seconds * 1000) : null
        },
    }
}
