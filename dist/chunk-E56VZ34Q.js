import { integrationDebug } from './chunk-F4GPHRGW.js';
import { getIntegrationConfig } from './chunk-62TZ7HHC.js';
import { getDefinition, serverAdapterFor, activeRegistry } from './chunk-UXG6YCBH.js';
import { runtime } from './chunk-2TOXMUPB.js';
import { integrationDebugChannel, INTEGRATION_STATUS_EVENT, isActivatable } from './chunk-MIQ6VNEW.js';

// src/server/test-runner.ts
var INTEGRATION_TEST_TIMEOUT_MS = 6e4;
var INTEGRATION_TEST_RETRY_DELAY_MS = 5e3;
var noTester = async () => {
  throw new Error("Integra\xE7\xE3o sem teste de conex\xE3o");
};
async function testerFor(id) {
  const def = await getDefinition(id);
  return def && serverAdapterFor(def)?.tester || noTester;
}
async function runIntegrationTest(id, options) {
  const tester = options.testers?.[id] ?? await testerFor(id);
  const dbg = integrationDebug(id);
  const startedAt = Date.now();
  const signal = AbortSignal.any([AbortSignal.timeout(INTEGRATION_TEST_TIMEOUT_MS), ...options.signal ? [options.signal] : []]);
  const emit = (level, message) => {
    options.emit?.(level, message);
    dbg[level === "error" ? "warn" : level](`[teste] ${message}`);
  };
  await markRunning(id, options.source);
  let result;
  let retriesLeft = Math.max(0, options.retries ?? 0);
  emit("info", options.source === "manual" ? "Iniciando teste de conex\xE3o" : "Verifica\xE7\xE3o peri\xF3dica de status");
  for (; ; ) {
    try {
      const outcome = await tester({ id, emit, signal });
      const warn = typeof outcome !== "string";
      const message = warn ? outcome.message : outcome;
      result = { ok: true, warn, latencyMs: Date.now() - startedAt, message };
      emit(warn ? "warn" : "success", `${message} (${result.latencyMs} ms)`);
      break;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (retriesLeft > 0 && !signal.aborted) {
        retriesLeft--;
        emit("warn", `${message}: tentando novamente`);
        if (await waitRetry(options.retryDelayMs ?? INTEGRATION_TEST_RETRY_DELAY_MS, signal)) continue;
      }
      result = { ok: false, latencyMs: Date.now() - startedAt, message };
      options.emit?.("error", message);
      dbg.error(`[teste] ${message}`);
      break;
    }
  }
  const health = await saveStatus(id, result, options.source);
  await publishStatus({ id, checking: false, health });
  return result;
}
function waitRetry(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(false);
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
async function statusModel() {
  await runtime().connect();
  return (await import('./modules/mongoose/core-models.js')).IntegrationStatus;
}
async function markRunning(id, source) {
  try {
    const IntegrationStatus = await statusModel();
    await IntegrationStatus.updateOne({ integrationId: id }, { $set: { runningSince: /* @__PURE__ */ new Date() }, $setOnInsert: { source } }, { upsert: true });
  } catch (error) {
    runtime().logger.warn({ err: error, integrationId: id }, "[integrations] Falha ao marcar teste em andamento");
  }
  await publishStatus({ id, checking: true });
}
async function saveStatus(id, result, source) {
  const health = {
    status: !result.ok ? "error" : result.warn ? "warn" : "ok",
    latencyMs: result.latencyMs,
    message: result.message.slice(0, 500),
    checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source,
    checking: false
  };
  try {
    const IntegrationStatus = await statusModel();
    await IntegrationStatus.updateOne(
      { integrationId: id },
      { $set: { status: health.status, latencyMs: health.latencyMs, message: health.message, checkedAt: new Date(health.checkedAt), source, runningSince: null } },
      { upsert: true }
    );
  } catch (error) {
    runtime().logger.warn({ err: error, integrationId: id }, "[integrations] Falha ao gravar status da integra\xE7\xE3o");
  }
  return health;
}
async function publishStatus(event) {
  try {
    const realtime = runtime().realtime;
    if (!realtime) return;
    if (realtime.isConfigured && !await realtime.isConfigured()) return;
    await realtime.trigger(integrationDebugChannel(event.id), INTEGRATION_STATUS_EVENT, event);
  } catch (error) {
    runtime().logger.warn({ err: error, integrationId: event.id }, "[integrations] Falha ao publicar status no realtime");
  }
}
async function healthCheckQueue() {
  const ids = [];
  for (const def of (await activeRegistry()).all()) {
    if (isActivatable(def)) {
      const values = await getIntegrationConfig(def.id).catch(() => null);
      if (values?.active !== true) continue;
    }
    ids.push(def.id);
  }
  return ids;
}
async function runAllIntegrationHealthChecks(concurrency = 3) {
  const queue = await healthCheckQueue();
  const results = {};
  async function worker() {
    for (let id = queue.shift(); id; id = queue.shift()) {
      results[id] = await runIntegrationTest(id, { source: "scheduler", retries: 1 });
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

export { INTEGRATION_TEST_RETRY_DELAY_MS, INTEGRATION_TEST_TIMEOUT_MS, runAllIntegrationHealthChecks, runIntegrationTest };
