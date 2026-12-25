/** Contadores e histogramas no formato texto do Prometheus, com o total de séries limitado por processo. */
export const createMetricsState = (maxSeries) => ({ families: new Map(), seriesCount: 0, maxSeries, limited: 0 });
const METRIC_NAME = /^[a-z][a-z0-9_]*$/;
const keyOf = (labels) => JSON.stringify(Object.entries(labels));
const escapeLabel = (value) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
function format(labels) {
    const entries = Object.entries(labels);
    return entries.length === 0 ? "" : `{${entries.map(([name, value]) => `${name}="${escapeLabel(value)}"`).join(",")}}`;
}
export function metricFamily(state, name, definition) {
    if (!METRIC_NAME.test(name))
        throw new Error(`Nome de métrica inválido: ${name}`);
    let family = state.families.get(name);
    if (!family)
        state.families.set(name, (family = { ...definition, series: new Map() }));
    return family;
}
function seriesOf(state, family, labels) {
    const key = keyOf(labels);
    const known = family.series.get(key);
    if (known)
        return known;
    if (state.seriesCount >= state.maxSeries) {
        state.limited++;
        return null;
    }
    const series = { labels, value: 0, ...(family.limits ? { buckets: Array.from({ length: family.limits.length + 1 }, () => 0) } : {}) };
    family.series.set(key, series);
    state.seriesCount++;
    return series;
}
/** Publica a série em zero antes da primeira medição. */
export function initSeries(state, family, labels) {
    seriesOf(state, family, labels);
}
export function incrementCounter(state, family, labels, amount = 1) {
    const series = seriesOf(state, family, labels);
    if (series)
        series.value += amount;
}
export function observeHistogram(state, family, labels, seconds) {
    const series = seriesOf(state, family, labels);
    if (!series?.buckets || !family.limits)
        return;
    const index = family.limits.findIndex((limit) => seconds <= limit);
    series.buckets[index === -1 ? family.limits.length : index]++;
    series.value += seconds;
}
export function renderMetricFamilies(state) {
    const lines = [];
    for (const [name, family] of state.families) {
        if (family.help)
            lines.push(`# HELP ${name} ${family.help.replace(/\n/g, " ")}`);
        lines.push(`# TYPE ${name} ${family.type}`);
        for (const series of family.series.values()) {
            if (!series.buckets || !family.limits) {
                lines.push(`${name}${format(series.labels)} ${series.value}`);
                continue;
            }
            let total = 0;
            series.buckets.forEach((value, index) => {
                total += value;
                lines.push(`${name}_bucket${format({ ...series.labels, le: index < family.limits.length ? String(family.limits[index]) : "+Inf" })} ${total}`);
            });
            lines.push(`${name}_sum${format(series.labels)} ${series.value}`, `${name}_count${format(series.labels)} ${total}`);
        }
    }
    return lines;
}
