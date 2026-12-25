/** Contadores e histogramas no formato texto do Prometheus, com o total de séries limitado por processo. */

export type MetricLabels = Record<string, string>

interface Series {
    labels: MetricLabels
    value: number
    /** Histograma: contagem por faixa (não cumulativa; a última é a sem limite). */
    buckets?: number[]
}

export interface MetricFamily {
    type: "counter" | "histogram"
    help?: string
    limits?: readonly number[]
    series: Map<string, Series>
}

export interface MetricsState {
    families: Map<string, MetricFamily>
    seriesCount: number
    /** Séries aceitas neste processo. */
    maxSeries: number
    /** Medições sem série por causa do limite. */
    limited: number
}

export const createMetricsState = (maxSeries: number): MetricsState => ({ families: new Map(), seriesCount: 0, maxSeries, limited: 0 })

const METRIC_NAME = /^[a-z][a-z0-9_]*$/
const keyOf = (labels: MetricLabels) => JSON.stringify(Object.entries(labels))
const escapeLabel = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")

function format(labels: MetricLabels): string {
    const entries = Object.entries(labels)
    return entries.length === 0 ? "" : `{${entries.map(([name, value]) => `${name}="${escapeLabel(value)}"`).join(",")}}`
}

export function metricFamily(state: MetricsState, name: string, definition: Pick<MetricFamily, "type" | "help" | "limits">): MetricFamily {
    if (!METRIC_NAME.test(name)) throw new Error(`Nome de métrica inválido: ${name}`)
    let family = state.families.get(name)
    if (!family) state.families.set(name, (family = { ...definition, series: new Map() }))
    return family
}

function seriesOf(state: MetricsState, family: MetricFamily, labels: MetricLabels): Series | null {
    const key = keyOf(labels)
    const known = family.series.get(key)
    if (known) return known
    if (state.seriesCount >= state.maxSeries) {
        state.limited++
        return null
    }
    const series: Series = { labels, value: 0, ...(family.limits ? { buckets: Array.from({ length: family.limits.length + 1 }, () => 0) } : {}) }
    family.series.set(key, series)
    state.seriesCount++
    return series
}

/** Publica a série em zero antes da primeira medição. */
export function initSeries(state: MetricsState, family: MetricFamily, labels: MetricLabels): void {
    seriesOf(state, family, labels)
}

export function incrementCounter(state: MetricsState, family: MetricFamily, labels: MetricLabels, amount = 1): void {
    const series = seriesOf(state, family, labels)
    if (series) series.value += amount
}

export function observeHistogram(state: MetricsState, family: MetricFamily, labels: MetricLabels, seconds: number): void {
    const series = seriesOf(state, family, labels)
    if (!series?.buckets || !family.limits) return
    const index = family.limits.findIndex((limit) => seconds <= limit)
    series.buckets[index === -1 ? family.limits.length : index]++
    series.value += seconds
}

export function renderMetricFamilies(state: MetricsState): string[] {
    const lines: string[] = []
    for (const [name, family] of state.families) {
        if (family.help) lines.push(`# HELP ${name} ${family.help.replace(/\n/g, " ")}`)
        lines.push(`# TYPE ${name} ${family.type}`)
        for (const series of family.series.values()) {
            if (!series.buckets || !family.limits) {
                lines.push(`${name}${format(series.labels)} ${series.value}`)
                continue
            }
            let total = 0
            series.buckets.forEach((value, index) => {
                total += value
                lines.push(`${name}_bucket${format({ ...series.labels, le: index < family.limits!.length ? String(family.limits![index]) : "+Inf" })} ${total}`)
            })
            lines.push(`${name}_sum${format(series.labels)} ${series.value}`, `${name}_count${format(series.labels)} ${total}`)
        }
    }
    return lines
}
