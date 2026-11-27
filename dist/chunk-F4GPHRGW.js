import { getIntegration } from './chunk-62TZ7HHC.js';
import { maskSensitive, formatLogLine } from './chunk-3I6XUUYS.js';
import { getDefinition } from './chunk-UXG6YCBH.js';
import { runtime } from './chunk-2TOXMUPB.js';
import { integrationDebugChannel, INTEGRATION_DEBUG_EVENT } from './chunk-MIQ6VNEW.js';
import { hostname } from 'os';

var FALLBACK_INSTANCE = `${hostname()}#${process.env.NODE_APP_INSTANCE ?? process.pid}`;
var FLUSH_MS = 500;
var PUSHER_MAX_BYTES = 9e3;
function instanceId() {
  try {
    return runtime().instanceId ?? FALLBACK_INSTANCE;
  } catch {
    return FALLBACK_INSTANCE;
  }
}
var buffers = /* @__PURE__ */ new Map();
var timers = /* @__PURE__ */ new Map();
function knownSecretsOf(values, secretKeys) {
  return secretKeys.map((key) => values[key]).filter((v) => typeof v === "string" && v.length > 0);
}
function chunkForPusher(lines, maxBytes = PUSHER_MAX_BYTES) {
  const chunks = [];
  let current = [];
  let size = 2;
  for (const original of lines) {
    let line = original;
    let lineSize = Buffer.byteLength(JSON.stringify(line));
    if (lineSize > maxBytes - 100) {
      line = { ...original, data: "[dados omitidos no tempo real \u2014 use Atualizar para ver o log completo]" };
      lineSize = Buffer.byteLength(JSON.stringify(line));
    }
    if (current.length > 0 && size + lineSize + 1 > maxBytes) {
      chunks.push(current);
      current = [];
      size = 2;
    }
    current.push(line);
    size += lineSize + 1;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}
async function flush(id) {
  timers.delete(id);
  const lines = buffers.get(id) ?? [];
  buffers.delete(id);
  if (lines.length === 0) return;
  try {
    const realtime = runtime().realtime;
    if (!realtime) return;
    for (const chunk of chunkForPusher(lines)) {
      await realtime.trigger(integrationDebugChannel(id), INTEGRATION_DEBUG_EVENT, { entries: chunk });
    }
  } catch {
  }
}
function enqueueForPusher(id, line) {
  const list = buffers.get(id) ?? [];
  list.push(line);
  buffers.set(id, list);
  if (!timers.has(id)) {
    const timer = setTimeout(() => void flush(id), FLUSH_MS);
    timer.unref?.();
    timers.set(id, timer);
  }
}
async function persist(line) {
  try {
    await runtime().connect();
    const { IntegrationLog } = await import('./modules/mongoose/core-models.js');
    await IntegrationLog.create({ ...line, ts: new Date(line.ts) });
  } catch (error) {
    runtime().logger.warn({ err: error instanceof Error ? error.message : error }, "[integrations] Falha ao gravar log de debug");
  }
}
async function emit(id, level, message, data, always) {
  const def = await getDefinition(id);
  if (!def) return;
  const resolved = await getIntegration(id);
  if (!resolved.debugMode && !always) return;
  const secrets = knownSecretsOf(resolved.values, def.secretFields.map((f) => f.key));
  const line = {
    integrationId: id,
    level,
    message: String(maskSensitive(message, secrets)),
    data: data === void 0 ? void 0 : maskSensitive(data, secrets),
    ts: (/* @__PURE__ */ new Date()).toISOString(),
    instance: instanceId()
  };
  const text = formatLogLine(line, { tag: def.name.toUpperCase() });
  if (level === "error") console.error(text);
  else if (level === "warn") console.warn(text);
  else console.log(text);
  await persist(line);
  if (def.streamsDebugOverPusher) enqueueForPusher(id, line);
}
var pending = /* @__PURE__ */ new Set();
function fire(id, level, message, data, always) {
  const task = emit(id, level, message, data, always).catch(() => void 0);
  pending.add(task);
  void task.finally(() => pending.delete(task));
}
async function drainIntegrationDebug() {
  await Promise.allSettled([...pending]);
}
function describeError(error) {
  if (error instanceof Error) {
    const cause = error.cause;
    return { name: error.name, message: error.message, ...cause ? { cause: describeError(cause) } : {} };
  }
  return error;
}
function integrationDebug(id, options = {}) {
  const always = options.always === true;
  return {
    info: (message, data) => fire(id, "info", message, data, always),
    step: (message, data) => fire(id, "step", message, data, always),
    request: (message, data) => fire(id, "request", message, data, always),
    response: (message, data) => fire(id, "response", message, data, always),
    success: (message, data) => fire(id, "success", message, data, always),
    warn: (message, data) => fire(id, "warn", message, data, always),
    error: (message, error, data) => fire(id, "error", message, error === void 0 ? data : { error: describeError(error), ...data ? { context: data } : {} }, always)
  };
}
async function debugFetch(dbg, label, url, init = {}, logged = {}) {
  const startedAt = Date.now();
  const headers = Object.fromEntries(new Headers(init.headers ?? {}).entries());
  const loggedUrl = logged.url ?? url;
  const loggedBody = logged.body ?? (typeof init.body === "string" ? init.body : void 0);
  dbg.request(`${label}: ${init.method ?? "GET"} ${loggedUrl}`, {
    headers,
    ...loggedBody !== void 0 ? { body: loggedBody.slice(0, 2e3) } : {}
  });
  try {
    const response = await fetch(url, init);
    dbg.response(`${label}: HTTP ${response.status} em ${Date.now() - startedAt} ms`, {
      status: response.status,
      requestId: response.headers?.get?.("x-request-id") ?? void 0
    });
    return response;
  } catch (error) {
    dbg.error(`${label}: falha de rede ap\xF3s ${Date.now() - startedAt} ms`, error, { url: loggedUrl });
    throw error;
  }
}

export { chunkForPusher, debugFetch, drainIntegrationDebug, integrationDebug };
