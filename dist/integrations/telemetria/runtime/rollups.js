import { bucketIndex, TELEMETRY_BUCKETS } from "../catalog.js";
import { TELEMETRY_REJECTIONS, TELEMETRY_SERVER_LIMITS } from "../protocol.js";
/** Resumos por hora esperando gravação. A chave é sempre fechada: operação, resultado, erro e release conhecida. */
const HOUR_MS = 3_600_000;
export const createRollupsState = () => ({ rollups: new Map(), transport: new Map() });
export const hourOf = (now) => Math.floor(now / HOUR_MS) * HOUR_MS;
const rollupKey = (row) => [row.hour, row.release.version, row.release.buildId, row.operation, row.outcome, row.errorType].join("|");
const COUNTERS = ["batches", "dropped", "failed", "refused", "sends", "sendMs", "rejected", "limited"];
/** Horas de transporte guardadas quando a gravação está parada (2 dias). */
const MAX_TRANSPORT_HOURS = 48;
export function addTransport(state, hour, values) {
    let row = state.transport.get(hour);
    if (!row) {
        if (state.transport.size >= MAX_TRANSPORT_HOURS)
            state.transport.delete(Math.min(...state.transport.keys()));
        state.transport.set(hour, (row = { hour, batches: 0, dropped: 0, failed: 0, refused: 0, sends: 0, sendMs: 0, rejected: 0, rejectedBy: {}, limited: 0 }));
    }
    for (const field of COUNTERS)
        row[field] += values[field] ?? 0;
    for (const reason of TELEMETRY_REJECTIONS) {
        const count = values.rejectedBy?.[reason];
        if (count)
            row.rejectedBy[reason] = (row.rejectedBy[reason] ?? 0) + count;
    }
}
function merge(state, row) {
    const key = rollupKey(row);
    const known = state.rollups.get(key);
    if (known) {
        known.count += row.count;
        known.estimated += row.estimated;
        known.totalMs += row.totalMs;
        row.buckets.forEach((value, index) => (known.buckets[index] += value));
    }
    else if (state.rollups.size >= TELEMETRY_SERVER_LIMITS.series)
        addTransport(state, row.hour, { limited: row.count });
    else
        state.rollups.set(key, { ...row, buckets: [...row.buckets] });
}
export function addRollup(state, now, measurement) {
    const buckets = Array.from({ length: TELEMETRY_BUCKETS.length + 1 }, () => 0);
    buckets[bucketIndex(measurement.durationMs / 1000)] = 1;
    merge(state, {
        hour: hourOf(now),
        release: measurement.release,
        operation: measurement.operation.name,
        side: measurement.operation.side,
        outcome: measurement.outcome,
        errorType: measurement.errorType,
        count: 1,
        estimated: 1 / measurement.sampleRate,
        totalMs: measurement.durationMs,
        buckets,
    });
}
/** Retira o que está pendente para gravar. */
export function drainRollups(state) {
    const drain = { rollups: [...state.rollups.values()], transport: [...state.transport.values()] };
    state.rollups.clear();
    state.transport.clear();
    return drain;
}
/** Devolve o que não foi gravado, somando ao que chegou depois e respeitando o limite. */
export function restoreRollups(state, drain) {
    for (const row of drain.rollups)
        merge(state, row);
    for (const { hour, ...values } of drain.transport)
        addTransport(state, hour, values);
}
