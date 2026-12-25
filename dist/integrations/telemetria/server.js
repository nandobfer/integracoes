import { TELEMETRY_BUCKETS, TELEMETRY_ERROR_TYPES, TELEMETRY_OPERATION_METRIC, TELEMETRY_RELEASE_AGES, TELEMETRY_RELEASE_METRIC, telemetryOutcomesOf } from "./catalog.js";
import { isTelemetryCancellation, telemetryErrorType, telemetryErrorTypeOfStatus } from "./errors.js";
import { clampDuration, normalizeSampleRate, TELEMETRY_SERVER_LIMITS } from "./protocol.js";
import { telemetryBatchSchema } from "./schema.js";
import { allowBatch, createIngestState, isSameOrigin, readLimitedBody, registerBatch, REJECTION_STATUS } from "./runtime/ingest.js";
import { createMetricsState, incrementCounter, initSeries, metricFamily, observeHistogram, renderMetricFamilies } from "./runtime/registry.js";
import { addRollup, addTransport, createRollupsState, drainRollups, hourOf, restoreRollups } from "./runtime/rollups.js";
/**
 * Servidor da telemetria, sem banco e sem a central: mede operações do catálogo, valida os lotes do navegador, monta o
 * texto do Prometheus e entrega os resumos por hora para o app gravar onde quiser (`drain`/`restore`).
 */
export { metricsRequestHandler, startMetricsEndpoint } from "./runtime/endpoint.js";
export { isSameOrigin } from "./runtime/ingest.js";
const NOOP = { ok: () => { }, error: () => { }, cancel: () => { } };
export function createTelemetryServer(options) {
    const { catalog, now = Date.now, random = Math.random } = options;
    const release = { version: options.release?.version ?? null, buildId: options.release?.buildId ?? null };
    const symbol = Symbol.for(`@nandobfer/integracoes/telemetria/${options.key ?? "default"}`);
    const shared = globalThis;
    const maxSeries = seriesLimit(options.maxSeries);
    const state = (shared[symbol] ??= {
        settings: { enabled: options.enabled ?? false, sampleRate: normalizeSampleRate(options.sampleRate ?? 1) },
        metrics: createMetricsState(maxSeries),
        rollups: createRollupsState(),
        ingest: createIngestState(),
        lastBatchAt: null,
        lastSignalAt: null,
    });
    state.metrics.maxSeries = Math.max(state.metrics.maxSeries, maxSeries);
    const schema = telemetryBatchSchema(catalog);
    const operations = metricFamily(state.metrics, TELEMETRY_OPERATION_METRIC, { type: "histogram", help: "Duração das operações do catálogo, em segundos (medições amostradas)", limits: TELEMETRY_BUCKETS });
    const labelsOf = (operation, outcome, errorType) => ({ feature: operation.feature, operation: operation.name, side: operation.side, outcome, error_type: errorType ?? "none" });
    // As séries nascem em zero: sem isso, o Prometheus não vê a primeira medição depois de um deploy como aumento.
    for (const operation of catalog.operations) {
        const outcomes = telemetryOutcomesOf(operation);
        for (const outcome of ["ok", "cancelled"])
            if (outcomes.includes(outcome))
                initSeries(state.metrics, operations, labelsOf(operation, outcome, null));
        if (outcomes.includes("error"))
            for (const errorType of TELEMETRY_ERROR_TYPES)
                initSeries(state.metrics, operations, labelsOf(operation, "error", errorType));
    }
    const releases = metricFamily(state.metrics, TELEMETRY_RELEASE_METRIC, { type: "counter", help: "Operações do navegador, pela idade da versão da página em relação à do servidor" });
    const ageLabels = (operation, outcome, age) => ({ operation, outcome, release_age: age !== null && Number.isInteger(age) && age >= 0 && age <= TELEMETRY_RELEASE_AGES ? String(age) : "other" });
    for (const operation of catalog.operations) {
        if (operation.side !== "browser")
            continue;
        for (const outcome of telemetryOutcomesOf(operation))
            for (let age = 0; age <= TELEMETRY_RELEASE_AGES + 1; age++)
                initSeries(state.metrics, releases, ageLabels(operation.name, outcome, age));
    }
    const lost = metricFamily(state.metrics, "telemetry_client_lost_total", { type: "counter", help: "Sinais perdidos no navegador, por motivo" });
    const sendSeconds = metricFamily(state.metrics, "telemetry_client_send_seconds_total", { type: "counter", help: "Tempo gasto pelo navegador no envio dos lotes" });
    const batches = metricFamily(state.metrics, "telemetry_batches_total", { type: "counter", help: "Lotes recebidos do navegador, por resultado" });
    function add(name, outcome, errorType, durationMs, sampleRate, from) {
        const operation = catalog.get(name);
        if (!operation || !telemetryOutcomesOf(operation).includes(outcome))
            return;
        const at = now();
        state.lastSignalAt = at;
        observeHistogram(state.metrics, operations, labelsOf(operation, outcome, errorType), durationMs / 1000);
        addRollup(state.rollups, at, { operation, outcome, errorType, durationMs, sampleRate, release: from });
        try {
            options.onMeasurement?.({ operation: operation.name, feature: operation.feature, side: operation.side, outcome, errorType, durationMs, sampleRate, release: from, at });
        }
        catch {
            // O observador nunca interrompe a medição.
        }
    }
    function start(operation) {
        const { enabled, sampleRate } = state.settings;
        if (!enabled || sampleRate <= 0 || random() >= sampleRate)
            return NOOP;
        const startedAt = performance.now();
        let done = false;
        const end = (outcome, errorType = null) => {
            if (done || !state.settings.enabled)
                return;
            done = true;
            try {
                add(operation, outcome, errorType, clampDuration(performance.now() - startedAt), sampleRate, release);
            }
            catch {
                // A coleta nunca interrompe a operação medida.
            }
        };
        return {
            ok: () => end("ok"),
            error: (error) => {
                if (isTelemetryCancellation(error))
                    return end("cancelled");
                end("error", typeof error === "number" ? telemetryErrorTypeOfStatus(error) : serverErrorType(error));
            },
            cancel: () => end("cancelled"),
        };
    }
    function reject(rejection) {
        incrementCounter(state.metrics, batches, { result: rejection });
        addTransport(state.rollups, hourOf(now()), { rejected: 1, rejectedBy: { [rejection]: 1 } });
        return { status: REJECTION_STATUS[rejection], rejection };
    }
    /** Sem sessão, qualquer um chega aqui: só conta a recusa de quem comprova que já teve acesso. */
    function refuseAccess(request, previousSession, allowOrigin) {
        const counted = previousSession && state.settings.enabled && allowOrigin(request) && allowBatch(state.ingest, `anterior:${previousSession}`, now());
        return counted ? reject("unauthorized") : { status: REJECTION_STATUS.unauthorized, rejection: "unauthorized" };
    }
    const replyWith = (accepted) => ({ status: 200, reply: { ...state.settings, accepted } });
    return {
        start,
        async measure(operation, run) {
            const interaction = start(operation);
            try {
                const result = await run();
                interaction.ok();
                return result;
            }
            catch (error) {
                interaction.error(error);
                throw error;
            }
        },
        async ingest(request, { session, previousSession, knownRelease, releaseAge = ({ buildId }) => (buildId !== null && buildId === release.buildId ? 0 : null), allowOrigin = isSameOrigin }) {
            if (!session)
                return refuseAccess(request, previousSession, allowOrigin);
            if (!allowOrigin(request))
                return reject("origin");
            // A resposta avisa o navegador que a coleta foi desligada; ele para de enviar.
            if (!state.settings.enabled)
                return replyWith(0);
            if (!allowBatch(state.ingest, session, now()))
                return reject("rate");
            if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? ""))
                return reject("type");
            const body = await readLimitedBody(request);
            if (body === null)
                return reject("size");
            let raw;
            try {
                raw = JSON.parse(body);
            }
            catch {
                return reject("schema");
            }
            const parsed = schema.safeParse(raw);
            if (!parsed.success)
                return reject("schema");
            const batch = parsed.data;
            const known = (batch.release.version !== null || batch.release.buildId !== null) && (!knownRelease || (await knownRelease(batch.release)));
            const age = known ? await releaseAge(batch.release) : null;
            if (!registerBatch(state.ingest, batch.id))
                return replyWith(0);
            const from = known ? batch.release : { version: null, buildId: null };
            state.lastBatchAt = now();
            incrementCounter(state.metrics, batches, { result: "accepted" });
            incrementCounter(state.metrics, lost, { reason: "queue_full" }, batch.loss.dropped);
            incrementCounter(state.metrics, lost, { reason: "send_failed" }, batch.loss.failed);
            incrementCounter(state.metrics, lost, { reason: "send_refused" }, batch.loss.refused);
            incrementCounter(state.metrics, sendSeconds, {}, batch.loss.sendMs / 1000);
            addTransport(state.rollups, hourOf(now()), { batches: 1, ...batch.loss });
            for (const signal of batch.signals) {
                add(signal.operation, signal.outcome, signal.errorType ?? null, signal.durationMs, signal.sampleRate, from);
                incrementCounter(state.metrics, releases, ageLabels(signal.operation, signal.outcome, age));
            }
            return replyWith(batch.signals.length);
        },
        counter(name, help) {
            const family = metricFamily(state.metrics, name, { type: "counter", help });
            return (labels, amount) => {
                if (state.settings.enabled)
                    incrementCounter(state.metrics, family, labels, amount);
            };
        },
        histogram(name, { help, limits = TELEMETRY_BUCKETS } = {}) {
            const family = metricFamily(state.metrics, name, { type: "histogram", help, limits });
            return (labels, seconds) => {
                if (state.settings.enabled)
                    observeHistogram(state.metrics, family, labels, seconds);
            };
        },
        render(extra) {
            const enabled = ["# HELP telemetry_collection_enabled Coleta ligada (1) ou desligada (0) na aplicação", "# TYPE telemetry_collection_enabled gauge", `telemetry_collection_enabled ${state.settings.enabled ? 1 : 0}`];
            if (!state.settings.enabled)
                return [...enabled, ""].join("\n");
            const own = ["# TYPE telemetry_sample_ratio gauge", `telemetry_sample_ratio ${state.settings.sampleRate}`, "# TYPE telemetry_series_limited_total counter", `telemetry_series_limited_total ${state.metrics.limited}`];
            return [...enabled, ...own, ...renderMetricFamilies(state.metrics), ...(extra?.() ?? []), ""].join("\n");
        },
        configure(next) {
            state.settings = {
                enabled: next.enabled ?? state.settings.enabled,
                sampleRate: next.sampleRate === undefined ? state.settings.sampleRate : normalizeSampleRate(next.sampleRate),
            };
        },
        settings: () => state.settings,
        drain: () => drainRollups(state.rollups),
        restore: (drain) => restoreRollups(state.rollups, drain),
        status: () => ({ lastBatchAt: state.lastBatchAt, lastSignalAt: state.lastSignalAt, series: state.metrics.seriesCount }),
    };
}
function seriesLimit(value = TELEMETRY_SERVER_LIMITS.series) {
    if (!Number.isInteger(value) || value < 1 || value > TELEMETRY_SERVER_LIMITS.maxSeries)
        throw new Error(`Telemetria: maxSeries deve ser um inteiro de 1 a ${TELEMETRY_SERVER_LIMITS.maxSeries}`);
    return value;
}
/** No servidor, um erro sem status nem código de rede é falha interna. */
function serverErrorType(error) {
    const type = telemetryErrorType(error);
    return type === "unknown" ? "server" : type;
}
/** Métricas básicas do processo Node, para o `extra` de `render`. */
export function processMetrics() {
    const memory = process.memoryUsage();
    const cpu = process.cpuUsage();
    return [
        "# TYPE process_cpu_seconds_total counter",
        `process_cpu_seconds_total ${(cpu.user + cpu.system) / 1e6}`,
        "# TYPE process_resident_memory_bytes gauge",
        `process_resident_memory_bytes ${memory.rss}`,
        "# TYPE nodejs_heap_size_used_bytes gauge",
        `nodejs_heap_size_used_bytes ${memory.heapUsed}`,
    ];
}
export const TELEMETRY_FLUSH_MS = TELEMETRY_SERVER_LIMITS.flushMs;
