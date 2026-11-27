export { CronJobRunError, FAST_JOB_LEASE_MS, FAST_SCHEDULER_TICK_MS, JOB_LEASE_MS, SCHEDULER_TICK_MS, registerBuiltInJobs, registerInternalJob, rescheduleJobs, runFastSchedulerTick, runJobNow, runSchedulerTick, startCronScheduler, syncJobState, tickReference } from '../chunk-TITAXGBF.js';
import { runIntegrationTest } from '../chunk-FMFLP3CD.js';
export { INTEGRATION_TEST_RETRY_DELAY_MS, INTEGRATION_TEST_TIMEOUT_MS, runAllIntegrationHealthChecks, runIntegrationTest } from '../chunk-FMFLP3CD.js';
export { AcaoAuditoria, DomainError, dbConnect, failResponse, logger, loggerFor, okResponse, parseBody, publishAppEvent, recordAudit, route, runAfterResponse, systemActorId, validationErrorResponse } from '../chunk-NH4MSVIR.js';
import { buildIntegrationUpdateSchema } from '../chunk-EIPPK7FQ.js';
import { scheduleSignature } from '../chunk-J7Z7WAFM.js';
import '../chunk-ILHFZSDW.js';
import { createAuditContext } from '../chunk-B6DM3TTL.js';
import '../chunk-OJQAJMAB.js';
import { integrationDebug } from '../chunk-PW23QMKS.js';
export { chunkForPusher, debugFetch, drainIntegrationDebug, integrationDebug } from '../chunk-PW23QMKS.js';
export { defineIntegrationServer, extendIntegrationServer } from '../chunk-BOC7MDQ3.js';
export { IntegrationTestError, describeFetchError, fail, stepSignal, warnResult } from '../chunk-T6H7PMPJ.js';
import { getIntegration, isIntegrationConfigured, buildResolvedIntegration, managedSwaggerUrl, getInternalBaseUrl, getIntegrationConfig } from '../chunk-6UWZWFFF.js';
export { CRONS_INTEGRATION_ID, activeApiKeyOf, buildResolvedIntegration, coercePublicValue, defaultInternalBaseUrl, getIntegration, getIntegrationConfig, getInternalBaseUrl, isIntegrationConfigured, managedSwaggerUrl, resolvePublicField, selectedApiKeysOf } from '../chunk-6UWZWFFF.js';
import { maskSensitive } from '../chunk-FNJARSFE.js';
import { isCardManagedField, findMissingConditionalField } from '../chunk-3XECGDTX.js';
import { activeRegistry, requireDefinition, SecretBoxKeyError, serverAdapterFor, getDefinition } from '../chunk-TKNWVJ6Q.js';
export { DEFAULT_SECRET_BOX_ENV, SECRET_BOX_VERSION, SecretBoxDecryptError, SecretBoxKeyError, activeRegistry, createSecretBox, getDefinition, invalidateDynamicIntegrations, isEncryptedSecret, requireDefinition, resolveSecretBoxKey, serverAdapterFor } from '../chunk-TKNWVJ6Q.js';
import { loadStoredIntegration, invalidateStoredIntegrations } from '../chunk-LY27AQUQ.js';
export { INTEGRATION_CACHE_TTL_MS, invalidateStoredIntegrations, loadStoredIntegration, loadStoredIntegrations } from '../chunk-LY27AQUQ.js';
import { runtime, setRuntime } from '../chunk-W2OY6UOL.js';
export { hasRuntime, readEnv, runtime, setRuntime } from '../chunk-W2OY6UOL.js';
import { defaultSwaggerUrl, isActivatable, EXPLORER_INTERNAL_BASE_URL } from '../chunk-572SWGSS.js';
import { z } from 'zod';

// src/server/service.ts
var INTEGRATION_AUDIT_ENTITY = "Integracao";
var IntegrationUpdateError = class extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.name = "IntegrationUpdateError";
  }
  status;
};
var RUNNING_STALE_MS = 75e3;
function toHealth(status, now = Date.now()) {
  if (!status) return { status: "unknown" };
  const runningSince = status.runningSince ? new Date(status.runningSince).getTime() : null;
  return {
    // Documento criado só pela marcação de início ainda não tem resultado.
    status: status.status ?? "unknown",
    latencyMs: status.latencyMs,
    message: status.message,
    checkedAt: status.checkedAt ? new Date(status.checkedAt).toISOString() : void 0,
    source: status.source,
    checking: runningSince !== null && now - runningSince < RUNNING_STALE_MS
  };
}
async function models() {
  await runtime().connect();
  return import('../core-models-7FYCDWVG.js');
}
async function listIntegrations() {
  const registry = await activeRegistry();
  const { IntegrationStatus } = await models();
  const defs = registry.all();
  const statuses = await IntegrationStatus.find({ integrationId: { $in: defs.map((d) => d.id) } }).lean();
  const statusById = new Map(statuses.map((s) => [s.integrationId, s]));
  return Promise.all(
    defs.map(async (def) => {
      const resolved = await getIntegration(def.id);
      return {
        id: def.id,
        name: def.name,
        description: def.description,
        environment: resolved.environment,
        debugMode: resolved.debugMode,
        health: toHealth(statusById.get(def.id)),
        ...def.parent ? { parent: def.parent } : {},
        ...def.kind ? { kind: def.kind } : {},
        path: registry.path(def.id),
        configured: isIntegrationConfigured(def, resolved)
      };
    })
  );
}
function toCronStateDto(state, now = Date.now()) {
  const iso = (d) => d ? new Date(d).toISOString() : void 0;
  return {
    jobId: state.jobId,
    nextRunAt: iso(state.nextRunAt),
    lastRunAt: iso(state.lastRunAt),
    lastFinishedAt: iso(state.lastFinishedAt),
    lastStatus: state.lastStatus ?? null,
    lastError: state.lastError ?? null,
    lastDurationMs: state.lastDurationMs ?? null,
    running: Boolean(state.lockedUntil && new Date(state.lockedUntil).getTime() > now)
  };
}
function jobsToReschedule(previous, next) {
  const before = new Map(previous.map((job) => [job.id, job]));
  return next.filter((job) => {
    if (!job.enabled) return false;
    const old = before.get(job.id);
    if (!old || !old.enabled) return true;
    return scheduleSignature(old.schedule) !== scheduleSignature(job.schedule);
  });
}
function hasCronJobs(def) {
  return def.publicFields.some((field) => field.kind === "cron-jobs");
}
async function getIntegrationDetail(id) {
  const def = await requireDefinition(id);
  const { IntegrationStatus, CronJobState } = await models();
  const stored = await loadStoredIntegration(id);
  const resolved = buildResolvedIntegration(def, stored);
  const status = await IntegrationStatus.findOne({ integrationId: id }).lean();
  const publicValues = {};
  const values = resolved.values;
  for (const field of def.publicFields) {
    if (isCardManagedField(field)) continue;
    publicValues[field.key] = values[field.key] ?? null;
  }
  const secrets = {};
  for (const field of def.secretFields) {
    const source = resolved.secretSources[field.key] ?? "none";
    secrets[field.key] = { configured: source !== "none", source, unreadable: resolved.secretErrors.includes(field.key) };
  }
  let cronStates;
  if (hasCronJobs(def)) {
    const states = await CronJobState.find({}).lean();
    cronStates = states.map((state) => toCronStateDto(state));
  }
  return {
    id,
    name: def.name,
    description: def.description,
    definition: def,
    environment: resolved.environment,
    debugMode: resolved.debugMode,
    publicValues,
    secrets,
    encryptionKeyConfigured: runtime().secretBox.isConfigured(),
    stored: resolved.stored,
    updatedAt: stored?.updatedAt ? new Date(stored.updatedAt).toISOString() : void 0,
    updatedBy: stored?.updatedBy,
    health: toHealth(status),
    swaggerUrl: await managedSwaggerUrl(def) ?? resolved.swaggerUrl ?? defaultSwaggerUrl(def, values) ?? null,
    swaggerUrlManaged: Boolean(def.managedSwaggerPath),
    explorerAuth: def.explorer?.authLabel ?? null,
    cronStates
  };
}
async function updateIntegration(id, input, actorId) {
  const def = await requireDefinition(id);
  const { Integration } = await models();
  const stored = await loadStoredIntegration(id);
  const before = buildResolvedIntegration(def, stored);
  const $set = {};
  const previousData = {};
  const newData = {};
  if (input.environment !== void 0 && input.environment !== before.environment) {
    $set.environment = input.environment;
    previousData.environment = before.environment;
    newData.environment = input.environment;
  }
  if (input.debugMode !== void 0 && input.debugMode !== before.debugMode) {
    $set.debugMode = input.debugMode;
    previousData.debugMode = before.debugMode;
    newData.debugMode = input.debugMode;
  }
  if (input.swaggerUrl !== void 0 && def.managedSwaggerPath) {
    throw new IntegrationUpdateError("A documenta\xE7\xE3o desta integra\xE7\xE3o \xE9 servida pelo pr\xF3prio app e n\xE3o pode ser alterada");
  }
  if (input.swaggerUrl !== void 0) {
    const next = input.swaggerUrl.trim() || null;
    const previous = before.swaggerUrl ?? null;
    if (next !== previous) {
      $set.swaggerUrl = next;
      previousData.swaggerUrl = previous;
      newData.swaggerUrl = next;
    }
  }
  const beforeValues = before.values;
  for (const [key, value] of Object.entries(input.publicValues ?? {})) {
    if (value === void 0) continue;
    if (JSON.stringify(beforeValues[key]) === JSON.stringify(value)) continue;
    $set[`publicValues.${key}`] = value;
    previousData[key] = beforeValues[key] ?? null;
    newData[key] = value;
  }
  const touchedPublic = Object.keys(input.publicValues ?? {});
  const missing = findMissingConditionalField(def.publicFields, { ...beforeValues, ...input.publicValues }, touchedPublic);
  if (missing) throw new IntegrationUpdateError(`${missing.label}: preenchimento obrigat\xF3rio`);
  for (const [key, action] of Object.entries(input.secrets ?? {})) {
    if (!action) continue;
    const field = def.secretFields.find((item) => item.key === key);
    if (field?.keyRing) throw new IntegrationUpdateError("Gerencie as chaves deste provedor na lista Chaves de API (aba Configura\xE7\xE3o)");
    if (field?.managed) throw new IntegrationUpdateError(`${field.label}: gravado s\xF3 pela configura\xE7\xE3o autom\xE1tica da integra\xE7\xE3o`);
    if (action.action === "clear") {
      $set[`secretValues.${key}`] = null;
      previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)";
      newData[key] = "(removido)";
      continue;
    }
    let box;
    try {
      box = runtime().secretBox.encrypt(action.value);
    } catch (error) {
      if (error instanceof SecretBoxKeyError) {
        throw new IntegrationUpdateError("N\xE3o \xE9 poss\xEDvel salvar campos privados: configure INTEGRATIONS_ENCRYPTION_KEY no servidor", 409);
      }
      throw error;
    }
    $set[`secretValues.${key}`] = box;
    previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)";
    newData[key] = "(alterado)";
  }
  if (Object.keys($set).length > 0) {
    if (!stored) {
      const doc = new Integration({ integrationId: id, environment: before.environment, debugMode: before.debugMode, publicValues: {}, secretValues: {} });
      doc.set("_auditContext", createAuditContext(actorId));
      await doc.save();
    }
    await Integration.updateOne({ integrationId: id }, { $set, _auditContext: { userId: actorId } });
    invalidateStoredIntegrations();
    if (hasCronJobs(def) && input.publicValues?.jobs !== void 0) {
      const previousJobs = beforeValues.jobs ?? [];
      const affected = jobsToReschedule(previousJobs, input.publicValues.jobs);
      if (affected.length > 0) {
        const { rescheduleJobs: rescheduleJobs2 } = await import('../scheduler-Y4WLTS3M.js');
        await rescheduleJobs2(affected);
      }
    }
    await runtime().audit({
      userId: actorId,
      entidade: INTEGRATION_AUDIT_ENTITY,
      entidadeId: id,
      acao: stored ? "ATUALIZAR" : "CRIAR",
      antes: previousData,
      depois: newData
    });
    if (isActivatable(def) && beforeValues.active !== true && newData.active === true) await runIntegrationEnableHook(def, actorId);
  }
  return getIntegrationDetail(id);
}
async function runIntegrationEnableHook(def, actorId) {
  const hook = serverAdapterFor(def)?.onEnable;
  if (!hook) return;
  try {
    await hook(actorId);
  } catch (error) {
    runtime().logger.error({ err: error, integrationId: def.id, userId: actorId }, "Falha na a\xE7\xE3o de ativa\xE7\xE3o da integra\xE7\xE3o");
  }
}
async function listIntegrationLogs(id, options = {}) {
  const { IntegrationLog } = await models();
  const limit = Math.min(Math.max(options.limit ?? 500, 1), 2e3);
  const query = { integrationId: id };
  if (options.after) query.ts = { $gt: options.after };
  if (options.scope) query["data.scope"] = options.scope;
  const docs = await IntegrationLog.find(query).sort({ ts: -1 }).limit(limit).lean();
  return docs.reverse().map((doc) => ({
    integrationId: doc.integrationId,
    level: doc.level,
    message: doc.message,
    data: doc.data,
    ts: new Date(doc.ts).toISOString(),
    instance: doc.instance
  }));
}

// src/server/openapi/adapters.ts
function trimSlash(url) {
  return url.replace(/\/+$/, "");
}
async function resolveExplorerTarget(id, values) {
  const def = await requireDefinition(id);
  const adapter = serverAdapterFor(def)?.explorer;
  if (!def.explorer || !adapter) return { baseUrl: null, authHeaders: {}, hasAdapter: false, authReady: false, clientAuthorization: false };
  let baseUrl;
  if (def.explorer.baseUrlField === EXPLORER_INTERNAL_BASE_URL) {
    baseUrl = await getInternalBaseUrl();
  } else {
    const raw = values[def.explorer.baseUrlField];
    baseUrl = typeof raw === "string" && raw.trim() ? trimSlash(raw.trim()) : null;
    if (baseUrl && def.explorer.originOnly) {
      try {
        baseUrl = new URL(baseUrl).origin;
      } catch {
        baseUrl = null;
      }
    }
  }
  const authHeaders = await adapter.authorize(values) ?? {};
  return { baseUrl, authHeaders, hasAdapter: true, authReady: Object.keys(authHeaders).length > 0, clientAuthorization: adapter.clientAuthorization === true };
}

// src/server/openapi/http.ts
async function readLimitedText(response, maxBytes) {
  if (!response.body) return { text: "", truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  let truncated = false;
  for (; ; ) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.byteLength > maxBytes) {
      chunks.push(value.subarray(0, maxBytes - size));
      size = maxBytes;
      truncated = true;
      await reader.cancel().catch(() => void 0);
      break;
    }
    chunks.push(value);
    size += value.byteLength;
  }
  const merged = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(merged), truncated };
}
async function fetchWithTimeout(url, init, timeoutMs, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: init.redirect ?? "follow" });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
function isTimeoutError(error) {
  const name = error?.name;
  return name === "TimeoutError" || name === "AbortError";
}

// src/core/openapi/types.ts
var HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];
var MUTATING_METHODS = ["post", "put", "patch", "delete"];
function isMutatingMethod(method) {
  return MUTATING_METHODS.includes(method);
}
var UNTAGGED = "Outros";

// src/server/openapi/parser.ts
var OpenApiSpecError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "OpenApiSpecError";
  }
};
var SCHEMA_REF_PREFIX = "#/components/schemas/";
var MAX_ALLOF_DEPTH = 8;
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function str(value) {
  return typeof value === "string" && value.trim() !== "" ? value : void 0;
}
function resolvePointer(doc, ref) {
  if (!ref.startsWith("#/")) return void 0;
  let current = doc;
  for (const raw of ref.slice(2).split("/")) {
    const key = decodeURIComponent(raw).replace(/~1/g, "/").replace(/~0/g, "~");
    if (!isObject(current) && !Array.isArray(current)) return void 0;
    current = current[key];
    if (current === void 0) return void 0;
  }
  return current;
}
function deref(doc, value, seen = /* @__PURE__ */ new Set()) {
  let current = value;
  while (isObject(current) && typeof current.$ref === "string") {
    const ref = current.$ref;
    if (seen.has(ref)) return void 0;
    seen.add(ref);
    current = resolvePointer(doc, ref);
  }
  return isObject(current) ? current : void 0;
}
function schemaNameFromRef(ref) {
  return ref.startsWith(SCHEMA_REF_PREFIX) ? decodeURIComponent(ref.slice(SCHEMA_REF_PREFIX.length)).replace(/~1/g, "/").replace(/~0/g, "~") : void 0;
}
function typeOf(raw) {
  if (Array.isArray(raw.type)) {
    const types = raw.type.filter((t) => typeof t === "string");
    const nonNull = types.filter((t) => t !== "null");
    return { type: nonNull.length === 1 ? nonNull[0] : nonNull.join(" | ") || void 0, nullable: types.includes("null") || void 0 };
  }
  return { type: str(raw.type), nullable: raw.nullable === true || void 0 };
}
function numberOr(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function normalizeSchema(doc, raw, depth = 0, allOfSeen = /* @__PURE__ */ new Set()) {
  if (!isObject(raw)) return {};
  if (typeof raw.$ref === "string") {
    const name = schemaNameFromRef(raw.$ref);
    if (name) return { ref: name };
    const target = raw.$ref.startsWith("#/") ? resolvePointer(doc, raw.$ref) : void 0;
    if (target === void 0 || depth > MAX_ALLOF_DEPTH) return { unresolved: raw.$ref };
    return normalizeSchema(doc, target, depth + 1, allOfSeen);
  }
  const { type, nullable } = typeOf(raw);
  const node = {
    title: str(raw.title),
    type,
    format: str(raw.format),
    description: str(raw.description),
    nullable,
    enum: Array.isArray(raw.enum) ? raw.enum : void 0,
    default: raw.default,
    example: raw.example !== void 0 ? raw.example : Array.isArray(raw.examples) ? raw.examples[0] : void 0,
    deprecated: raw.deprecated === true || void 0,
    readOnly: raw.readOnly === true || void 0,
    writeOnly: raw.writeOnly === true || void 0,
    minimum: numberOr(raw.minimum),
    maximum: numberOr(raw.maximum),
    minLength: numberOr(raw.minLength),
    maxLength: numberOr(raw.maxLength),
    pattern: str(raw.pattern)
  };
  if (raw.const !== void 0 && node.enum === void 0) node.enum = [raw.const];
  if (isObject(raw.properties)) {
    node.properties = {};
    for (const [key, value] of Object.entries(raw.properties)) node.properties[key] = normalizeSchema(doc, value, depth + 1, allOfSeen);
  }
  if (Array.isArray(raw.required)) node.required = raw.required.filter((r) => typeof r === "string");
  if (raw.items !== void 0) node.items = normalizeSchema(doc, raw.items, depth + 1, allOfSeen);
  if (typeof raw.additionalProperties === "boolean") node.additionalProperties = raw.additionalProperties;
  else if (isObject(raw.additionalProperties)) node.additionalProperties = normalizeSchema(doc, raw.additionalProperties, depth + 1, allOfSeen);
  if (Array.isArray(raw.oneOf)) node.oneOf = raw.oneOf.map((s) => normalizeSchema(doc, s, depth + 1, allOfSeen));
  if (Array.isArray(raw.anyOf)) {
    const alternatives = raw.anyOf.filter((s) => !(isObject(s) && s.type === "null"));
    if (alternatives.length < raw.anyOf.length) node.nullable = true;
    if (alternatives.length === 1 && !node.type && !node.properties) {
      const single = normalizeSchema(doc, alternatives[0], depth + 1, allOfSeen);
      Object.assign(node, { ...single, ...stripUndefined(node), ref: single.ref });
    } else if (alternatives.length > 0) {
      node.anyOf = alternatives.map((s) => normalizeSchema(doc, s, depth + 1, allOfSeen));
    }
  }
  if (Array.isArray(raw.allOf)) mergeAllOf(doc, node, raw.allOf, depth, allOfSeen);
  return stripUndefined(node);
}
function stripUndefined(value) {
  for (const key of Object.keys(value)) if (value[key] === void 0) delete value[key];
  return value;
}
function mergeAllOf(doc, node, members, depth, seen) {
  for (const member of members) {
    let raw = member;
    if (isObject(member) && typeof member.$ref === "string") {
      if (seen.has(member.$ref) || depth > MAX_ALLOF_DEPTH) {
        node.circular = true;
        continue;
      }
      raw = resolvePointer(doc, member.$ref);
      if (raw === void 0) {
        node.unresolved = member.$ref;
        continue;
      }
      seen = new Set(seen).add(member.$ref);
    }
    const part = normalizeSchema(doc, raw, depth + 1, seen);
    if (part.properties) node.properties = { ...node.properties ?? {}, ...part.properties };
    if (part.required) node.required = Array.from(/* @__PURE__ */ new Set([...node.required ?? [], ...part.required]));
    node.type ??= part.type ?? (part.properties ? "object" : void 0);
    node.description ??= part.description;
    node.title ??= part.title;
    node.format ??= part.format;
    node.enum ??= part.enum;
    node.items ??= part.items;
    if (part.ref && !part.properties && members.length === 1) node.ref = part.ref;
  }
}
function normalizeParameter(doc, raw) {
  const param = deref(doc, raw);
  if (!param) return null;
  const name = str(param.name);
  const location = param.in;
  if (!name || location !== "path" && location !== "query" && location !== "header") return null;
  let schema = normalizeSchema(doc, param.schema);
  if (!param.schema && isObject(param.content)) {
    const first = Object.values(param.content)[0];
    if (isObject(first)) schema = normalizeSchema(doc, first.schema);
  }
  return stripUndefined({
    name,
    in: location,
    required: location === "path" ? true : param.required === true,
    description: str(param.description),
    deprecated: param.deprecated === true || void 0,
    schema,
    example: param.example !== void 0 ? param.example : firstExampleValue(doc, param.examples)
  });
}
function firstExampleValue(doc, examples) {
  if (!isObject(examples)) return void 0;
  const first = deref(doc, Object.values(examples)[0]);
  return first?.value;
}
function pickContentType(types) {
  return types.find((t) => t.toLowerCase().split(";")[0].trim() === "application/json") ?? types.find((t) => /\+json\b/i.test(t)) ?? types[0];
}
function normalizeRequestBody(doc, raw) {
  const body = deref(doc, raw);
  if (!body || !isObject(body.content)) return void 0;
  const contentTypes = Object.keys(body.content);
  const contentType = pickContentType(contentTypes);
  if (!contentType) return void 0;
  const media = body.content[contentType];
  const mediaObj = isObject(media) ? media : {};
  return stripUndefined({
    required: body.required === true,
    description: str(body.description),
    contentType,
    contentTypes,
    schema: mediaObj.schema !== void 0 ? normalizeSchema(doc, mediaObj.schema) : void 0,
    example: mediaObj.example !== void 0 ? mediaObj.example : firstExampleValue(doc, mediaObj.examples)
  });
}
function normalizeResponses(doc, raw) {
  if (!isObject(raw)) return [];
  return Object.entries(raw).map(([status, value]) => {
    const response = deref(doc, value);
    if (!response) return { status };
    const types = isObject(response.content) ? Object.keys(response.content) : [];
    const contentType = pickContentType(types);
    const media = contentType && isObject(response.content) ? response.content[contentType] : void 0;
    return stripUndefined({
      status,
      description: str(response.description),
      contentType,
      schema: isObject(media) && media.schema !== void 0 ? normalizeSchema(doc, media.schema) : void 0
    });
  }).sort((a, b) => a.status.localeCompare(b.status));
}
function isSecured(security) {
  return Array.isArray(security) && security.some((req) => isObject(req) && Object.keys(req).length > 0);
}
function operationKey(method, path) {
  return `${method.toUpperCase()} ${path}`;
}
function parseOpenApiSpec(input) {
  if (!isObject(input)) throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x (JSON inv\xE1lido)");
  if (typeof input.swagger === "string") {
    throw new OpenApiSpecError(`A especifica\xE7\xE3o \xE9 Swagger ${input.swagger}; apenas OpenAPI 3.x \xE9 aceito`);
  }
  const version = str(input.openapi);
  if (!version || !/^3\.\d+/.test(version)) {
    throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x");
  }
  const doc = input;
  const info = isObject(doc.info) ? doc.info : {};
  const paths = isObject(doc.paths) ? doc.paths : {};
  const operations = [];
  for (const [path, rawItem] of Object.entries(paths)) {
    const item = deref(doc, rawItem);
    if (!item) continue;
    const shared = Array.isArray(item.parameters) ? item.parameters : [];
    for (const method of HTTP_METHODS) {
      const op = item[method];
      if (!isObject(op)) continue;
      const byKey = /* @__PURE__ */ new Map();
      for (const raw of [...shared, ...Array.isArray(op.parameters) ? op.parameters : []]) {
        const param = normalizeParameter(doc, raw);
        if (param) byKey.set(`${param.in}:${param.name}`, param);
      }
      const tags2 = Array.isArray(op.tags) ? op.tags.filter((t) => typeof t === "string" && t.trim() !== "") : [];
      operations.push(
        stripUndefined({
          key: operationKey(method, path),
          operationId: str(op.operationId),
          method,
          path,
          summary: str(op.summary),
          description: str(op.description),
          deprecated: op.deprecated === true,
          tags: tags2.length > 0 ? tags2 : [UNTAGGED],
          parameters: Array.from(byKey.values()),
          requestBody: normalizeRequestBody(doc, op.requestBody),
          responses: normalizeResponses(doc, op.responses),
          secured: isSecured(op.security !== void 0 ? op.security : doc.security)
        })
      );
    }
  }
  const declared = Array.isArray(doc.tags) ? doc.tags.filter(isObject) : [];
  const groups = /* @__PURE__ */ new Map();
  for (const tag of declared) {
    const name = str(tag.name);
    if (name && !groups.has(name)) groups.set(name, stripUndefined({ name, description: str(tag.description), operations: [] }));
  }
  for (const op of operations) {
    for (const tag of op.tags) {
      if (!groups.has(tag)) groups.set(tag, { name: tag, operations: [] });
      groups.get(tag).operations.push(op.key);
    }
  }
  const tags = Array.from(groups.values()).filter((group) => group.operations.length > 0);
  tags.sort((a, b) => Number(a.name === UNTAGGED) - Number(b.name === UNTAGGED));
  const schemas = {};
  const components = isObject(doc.components) ? doc.components : {};
  if (isObject(components.schemas)) {
    for (const [name, raw] of Object.entries(components.schemas)) {
      schemas[name] = normalizeSchema(doc, raw, 0, /* @__PURE__ */ new Set([`${SCHEMA_REF_PREFIX}${name}`]));
    }
  }
  const servers = Array.isArray(doc.servers) ? doc.servers.map((s) => isObject(s) ? str(s.url) : void 0).filter((u) => Boolean(u)) : [];
  return {
    openapi: version,
    info: stripUndefined({
      title: str(info.title) ?? "API",
      version: str(info.version) ?? "",
      description: str(info.description)
    }),
    servers,
    tags,
    operations,
    schemas
  };
}

// src/server/openapi/spec-source.ts
var SPEC_FETCH_TIMEOUT_MS = 1e4;
var SPEC_MAX_BYTES = 5 * 1024 * 1024;
var SPEC_CACHE_TTL_MS = 10 * 6e4;
var HTML_MAX_BYTES = 512 * 1024;
var cache = /* @__PURE__ */ new Map();
function findSpecUrlCandidates(text, pageUrl) {
  const found = [];
  const patterns = [
    /\burl\s*:\s*["'`]([^"'`]+)["'`]/g,
    // SwaggerUIBundle({ url: "/openapi.json" })
    /\bspec-url\s*=\s*["']([^"']+)["']/g,
    // <redoc spec-url="...">
    /\bdata-url\s*=\s*["']([^"']+)["']/g
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[1].trim();
      if (!raw || raw.startsWith("javascript:")) continue;
      try {
        found.push(new URL(raw, pageUrl).toString());
      } catch {
      }
    }
  }
  return Array.from(new Set(found));
}
function siblingSpecUrls(pageUrl) {
  const url = new URL(pageUrl);
  const dir = url.pathname.replace(/\/[^/]*$/, "/");
  const out = /* @__PURE__ */ new Set();
  for (const base of [dir, "/"]) {
    for (const name of ["openapi.json", "swagger.json", "v3/api-docs"]) out.add(new URL(`${base}${name}`, url.origin).toString());
  }
  return Array.from(out);
}
async function fetchText(url, maxBytes) {
  let response;
  try {
    response = await fetchWithTimeout(url, { headers: { Accept: "application/json, text/html;q=0.9, */*;q=0.5" } }, SPEC_FETCH_TIMEOUT_MS);
  } catch (error) {
    if (isTimeoutError(error)) throw new OpenApiSpecError("A documenta\xE7\xE3o n\xE3o respondeu em 10 segundos");
    throw new OpenApiSpecError("N\xE3o foi poss\xEDvel acessar a documenta\xE7\xE3o (falha de rede)");
  }
  if (!response.ok) throw new OpenApiSpecError(`A documenta\xE7\xE3o respondeu HTTP ${response.status}`);
  const { text, truncated } = await readLimitedText(response, maxBytes);
  if (truncated) throw new OpenApiSpecError("A especifica\xE7\xE3o excede o limite de 5 MB");
  return { url: response.url || url, contentType: response.headers.get("content-type") ?? "", text };
}
function tryParseJson(text) {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith("{")) return void 0;
  try {
    return JSON.parse(trimmed);
  } catch {
    return void 0;
  }
}
async function trySpecAt(url) {
  try {
    const fetched = await fetchText(url, SPEC_MAX_BYTES);
    const json2 = tryParseJson(fetched.text);
    if (json2 === void 0) return null;
    return { spec: parseOpenApiSpec(json2), specUrl: fetched.url, fetchedAt: (/* @__PURE__ */ new Date()).toISOString() };
  } catch (error) {
    if (error instanceof OpenApiSpecError && /Swagger/.test(error.message)) throw error;
    return null;
  }
}
async function loadOpenApiSpec(swaggerUrl, options = {}) {
  const cached = cache.get(swaggerUrl);
  if (!options.refresh && cached && Date.now() - cached.at < SPEC_CACHE_TTL_MS) return cached.value;
  const first = await fetchText(swaggerUrl, SPEC_MAX_BYTES);
  const json2 = tryParseJson(first.text);
  let loaded = null;
  if (json2 !== void 0) {
    loaded = { spec: parseOpenApiSpec(json2), specUrl: first.url, fetchedAt: (/* @__PURE__ */ new Date()).toISOString() };
  } else if (/html|javascript/i.test(first.contentType) || /<html|SwaggerUIBundle/i.test(first.text.slice(0, HTML_MAX_BYTES))) {
    const html = first.text.slice(0, HTML_MAX_BYTES);
    const candidates = findSpecUrlCandidates(html, first.url);
    if (/swagger-initializer\.js/.test(html)) {
      try {
        const initializer = await fetchText(new URL("swagger-initializer.js", first.url).toString(), HTML_MAX_BYTES);
        candidates.push(...findSpecUrlCandidates(initializer.text, initializer.url));
      } catch {
      }
    }
    candidates.push(...siblingSpecUrls(first.url));
    for (const candidate of Array.from(new Set(candidates))) {
      loaded = await trySpecAt(candidate);
      if (loaded) break;
    }
  }
  if (!loaded) throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x");
  cache.set(swaggerUrl, { at: Date.now(), value: loaded });
  return loaded;
}

// src/server/openapi/explorer-service.ts
var EXPLORE_TIMEOUT_MS = 3e4;
var EXPLORE_MAX_RESPONSE_BYTES = 1024 * 1024;
var DEBUG_BODY_PREVIEW = 4e3;
var FORBIDDEN_HEADERS = /* @__PURE__ */ new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "host",
  "content-length",
  "connection",
  "transfer-encoding",
  "x-sap-authorization"
]);
var EXPOSED_RESPONSE_HEADERS = ["content-type", "content-length", "date", "location", "x-request-id", "retry-after", "etag", "cache-control"];
var ExplorerError = class extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.name = "ExplorerError";
  }
  status;
};
async function requireSwaggerUrl(id) {
  const resolved = await getIntegration(id);
  if (!resolved.swaggerUrl) throw new ExplorerError("Cadastre a Documenta\xE7\xE3o Swagger (OpenAPI) da integra\xE7\xE3o para explorar", 409);
  return resolved.swaggerUrl;
}
function effectiveBaseUrl(adapterBase, servers, specUrl) {
  if (adapterBase) return adapterBase;
  const server = servers.find((s) => !s.includes("{"));
  try {
    if (server) return new URL(server, specUrl).toString().replace(/\/+$/, "");
    return new URL(specUrl).origin;
  } catch {
    return new URL(specUrl).origin;
  }
}
async function getExplorerSpec(id, options = {}) {
  const swaggerUrl = await requireSwaggerUrl(id);
  const loaded = await loadOpenApiSpec(swaggerUrl, options);
  const resolved = await getIntegration(id);
  const target = await resolveExplorerTarget(id, resolved.values);
  return {
    spec: loaded.spec,
    specUrl: loaded.specUrl,
    baseUrl: effectiveBaseUrl(target.baseUrl, loaded.spec.servers, loaded.specUrl),
    auth: target.hasAdapter ? (await requireDefinition(id)).explorer?.authLabel ?? null : null,
    authReady: target.authReady,
    clientAuthorization: target.clientAuthorization,
    fetchedAt: loaded.fetchedAt
  };
}
function buildOperationPath(operation, values = {}) {
  const path = operation.path.replace(/\{([^}]+)\}/g, (_match, name) => {
    const value = values[name];
    if (value === void 0 || value === "") throw new ExplorerError(`Informe o par\xE2metro de caminho "${name}"`);
    return encodeURIComponent(value);
  });
  return path;
}
function buildTargetUrl(baseUrl, path, query = {}) {
  const base = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  const url = new URL(path.replace(/^\/+/, ""), base);
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== void 0 && item !== "") url.searchParams.append(key, item);
    }
  }
  return url;
}
function sanitizeClientHeaders(headers = {}, allowAuthorization = false) {
  const out = {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.trim().toLowerCase();
    if (!lower || /[\r\n]/.test(value)) continue;
    if (FORBIDDEN_HEADERS.has(lower) && !(allowAuthorization && lower === "authorization")) continue;
    out[name.trim()] = value;
  }
  return out;
}
function preview(text) {
  return text.length > DEBUG_BODY_PREVIEW ? `${text.slice(0, DEBUG_BODY_PREVIEW)}\u2026 (${text.length} caracteres)` : text;
}
async function executeExplorerOperation(id, input, actorId, signal) {
  const swaggerUrl = await requireSwaggerUrl(id);
  const loaded = await loadOpenApiSpec(swaggerUrl);
  const operation = loaded.spec.operations.find((op) => op.key === input.operation);
  if (!operation) throw new ExplorerError("Opera\xE7\xE3o n\xE3o encontrada na especifica\xE7\xE3o. Recarregue a documenta\xE7\xE3o.", 404);
  const resolved = await getIntegration(id);
  const target = await resolveExplorerTarget(id, resolved.values);
  const baseUrl = effectiveBaseUrl(target.baseUrl, loaded.spec.servers, loaded.specUrl);
  const url = buildTargetUrl(baseUrl, buildOperationPath(operation, input.path), input.query);
  const sameOrigin = target.baseUrl !== null && new URL(target.baseUrl).origin === url.origin;
  const headers = {
    Accept: "application/json, */*;q=0.8",
    // `Authorization` do cliente só quando o adaptador permite (API interna, sem credencial injetada).
    ...sanitizeClientHeaders(input.headers, sameOrigin && target.clientAuthorization),
    ...sameOrigin ? target.authHeaders : {}
  };
  const hasBody = input.body !== void 0 && input.body !== "" && operation.method !== "get" && operation.method !== "head";
  if (hasBody) headers["Content-Type"] = operation.requestBody?.contentType ?? "application/json";
  const dbg = integrationDebug(id);
  const method = operation.method.toUpperCase();
  const secrets = Object.values(target.authHeaders);
  dbg.request(`[explorar] ${method} ${url.pathname}${url.search}`, {
    operation: operation.operationId ?? operation.key,
    headers: maskSensitive(headers, secrets),
    ...hasBody ? { body: preview(input.body) } : {}
  });
  const startedAt = Date.now();
  let response;
  try {
    response = await fetchWithTimeout(
      url.toString(),
      { method, headers, body: hasBody ? input.body : void 0, redirect: "manual" },
      EXPLORE_TIMEOUT_MS,
      signal
    );
  } catch (error) {
    const latencyMs2 = Date.now() - startedAt;
    if (isTimeoutError(error) && !signal?.aborted) {
      dbg.error(`[explorar] ${method} ${url.pathname} \u2192 sem resposta em ${EXPLORE_TIMEOUT_MS / 1e3}s`);
      throw new ExplorerError(`A integra\xE7\xE3o n\xE3o respondeu em ${EXPLORE_TIMEOUT_MS / 1e3} segundos`, 504);
    }
    dbg.error(`[explorar] ${method} ${url.pathname} \u2192 falha de rede ap\xF3s ${latencyMs2} ms`, error);
    throw new ExplorerError("N\xE3o foi poss\xEDvel conectar \xE0 integra\xE7\xE3o", 502);
  }
  const { text, truncated } = await readLimitedText(response, EXPLORE_MAX_RESPONSE_BYTES);
  const latencyMs = Date.now() - startedAt;
  const responseHeaders = {};
  for (const name of EXPOSED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) responseHeaders[name] = value;
  }
  const body = String(maskSensitive(text, secrets));
  const level = response.status >= 400 ? "warn" : "response";
  dbg[level](`[explorar] ${method} ${url.pathname} \u2192 ${response.status} (${latencyMs} ms)`, {
    status: response.status,
    body: preview(body),
    ...truncated ? { truncated: true } : {}
  });
  if (isMutatingMethod(operation.method)) {
    await runtime().audit({
      userId: actorId,
      entidade: INTEGRATION_AUDIT_ENTITY,
      entidadeId: id,
      acao: "ATUALIZAR",
      depois: {
        explorador: `${method} ${operation.path}`,
        operacao: operation.operationId ?? operation.key,
        status: response.status
      }
    });
  }
  return {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
    contentType: response.headers.get("content-type"),
    body,
    truncated,
    latencyMs,
    url: `${url.origin}${url.pathname}${url.search}`
  };
}

// src/server/router.ts
var DEFAULT_MOUNT = "integrations";
function json(body, status = 200) {
  return Response.json(body, { status });
}
var ok = (data, extra = {}) => json({ success: true, data, ...extra });
var fail2 = (error, status = 400, extra = {}) => json({ success: false, error, ...extra }, status);
var notFound = () => fail2("Integra\xE7\xE3o n\xE3o encontrada", 404);
function logRouteError(route2, method, error) {
  runtime().logger.error({ err: error, route: route2, method }, "[integrations] Erro na rota");
}
async function resolveOwner(entry, params) {
  if (entry.owner) return entry.owner;
  if (params.id) return await getDefinition(params.id) ?? void 0;
  return null;
}
var stringMap = z.record(z.string().max(200), z.string().max(4e3));
var executeSchema = z.object({
  operation: z.string().min(1, "Informe a opera\xE7\xE3o").max(2100),
  path: stringMap.optional(),
  query: z.record(z.string().max(200), z.union([z.string().max(4e3), z.array(z.string().max(4e3)).max(50)])).optional(),
  headers: stringMap.optional(),
  body: z.string().max(1024 * 1024, "O corpo excede o limite de 1 MB").optional()
}).strict();
var BUILTIN_ROUTES = [
  {
    method: "GET",
    path: "",
    action: "view",
    async handler() {
      try {
        return ok(await listIntegrations());
      } catch (error) {
        logRouteError("/api/integrations", "GET", error);
        return fail2("Erro ao listar integra\xE7\xF5es", 500);
      }
    }
  },
  {
    method: "GET",
    path: ":id",
    action: "view",
    async handler({ params }) {
      try {
        return ok(await getIntegrationDetail(params.id));
      } catch (error) {
        logRouteError("/api/integrations/[id]", "GET", error);
        return fail2("Erro ao carregar a integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "PATCH",
    path: ":id",
    action: "edit",
    async handler({ params, request, actor }) {
      try {
        const def = await getDefinition(params.id);
        const body = await request.json().catch(() => null);
        const parsed = buildIntegrationUpdateSchema(def).safeParse(body);
        if (!parsed.success) return fail2(parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", 400, { code: "VALIDATION_ERROR", details: parsed.error.issues });
        const data = await updateIntegration(def.id, parsed.data, actor.id);
        return json({ success: true, data, message: "Integra\xE7\xE3o salva" });
      } catch (error) {
        if (error instanceof IntegrationUpdateError) return fail2(error.message, error.status);
        logRouteError("/api/integrations/[id]", "PATCH", error);
        return fail2("Erro ao salvar a integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/test",
    action: "test",
    handler({ params, request }) {
      const id = params.id;
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          let open = true;
          const write = (event) => {
            if (!open) return;
            try {
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}
`));
            } catch {
              open = false;
            }
          };
          const result = await runIntegrationTest(id, {
            source: "manual",
            signal: request.signal,
            emit: (level, message) => write({ type: "log", level, message, ts: (/* @__PURE__ */ new Date()).toISOString() })
          });
          write({ type: "result", ...result, ts: (/* @__PURE__ */ new Date()).toISOString() });
          if (open) controller.close();
        }
      });
      return new Response(stream, {
        headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" }
      });
    }
  },
  {
    method: "GET",
    path: ":id/logs",
    action: "logs",
    async handler({ params, request }) {
      try {
        const search = new URL(request.url).searchParams;
        const after = search.get("after");
        const limit = Number(search.get("limit") ?? "500");
        const afterDate = after ? new Date(after) : void 0;
        const scope = search.get("scope")?.trim().slice(0, 100) || void 0;
        const data = await listIntegrationLogs(params.id, {
          scope,
          after: afterDate && !Number.isNaN(afterDate.getTime()) ? afterDate : void 0,
          limit: Number.isFinite(limit) ? limit : 500
        });
        return ok(data);
      } catch (error) {
        logRouteError("/api/integrations/[id]/logs", "GET", error);
        return fail2("Erro ao carregar os logs", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/explore",
    action: "explore",
    async handler({ params, request, actor }) {
      try {
        const parsed = executeSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail2(parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", 400, { code: "VALIDATION_ERROR" });
        return ok(await executeExplorerOperation(params.id, parsed.data, actor.id, request.signal));
      } catch (error) {
        if (error instanceof ExplorerError) return fail2(error.message, error.status);
        if (error instanceof OpenApiSpecError) return fail2(error.message, 422, { code: "INVALID_SPEC" });
        logRouteError("/api/integrations/[id]/explore", "POST", error);
        return fail2("Erro ao executar a opera\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "GET",
    path: ":id/openapi",
    action: "explore",
    async handler({ params, request }) {
      try {
        const refresh = new URL(request.url).searchParams.get("refresh") === "1";
        return ok(await getExplorerSpec(params.id, { refresh }));
      } catch (error) {
        if (error instanceof ExplorerError) return fail2(error.message, error.status);
        if (error instanceof OpenApiSpecError) return fail2(error.message, 422, { code: "INVALID_SPEC" });
        logRouteError("/api/integrations/[id]/openapi", "GET", error);
        return fail2("Erro ao carregar a documenta\xE7\xE3o da integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/jobs/:jobId/run",
    action: "run",
    async handler({ params, actor }) {
      const def = await getDefinition(params.id);
      if (!def?.publicFields.some((field) => field.kind === "cron-jobs")) return fail2("Integra\xE7\xE3o sem rotinas", 404);
      const { CronJobRunError: CronJobRunError2, runJobNow: runJobNow2 } = await import('../scheduler-Y4WLTS3M.js');
      try {
        const jobId = params.jobId;
        const result = await runJobNow2(jobId);
        await runtime().audit({
          userId: actor.id,
          entidade: INTEGRATION_AUDIT_ENTITY,
          entidadeId: def.id,
          acao: "ATUALIZAR",
          depois: { execucaoManual: jobId, resultado: result.ok ? "ok" : "erro", mensagem: result.message.slice(0, 500), duracaoMs: result.durationMs }
        });
        runtime().logger.info({ jobId, ok: result.ok, durationMs: result.durationMs }, "[scheduler] Rotina executada manualmente");
        return ok(result);
      } catch (error) {
        if (error instanceof CronJobRunError2) return fail2(error.message, error.status);
        logRouteError("/api/integrations/[id]/jobs/[jobId]/run", "POST", error);
        return fail2("Erro ao executar a rotina", 500);
      }
    }
  }
];
function splitPath(path) {
  return path.split("/").filter(Boolean);
}
function matchPath(pattern, segments) {
  if (pattern.length !== segments.length) return null;
  const params = {};
  for (let index = 0; index < pattern.length; index++) {
    const part = pattern[index];
    const value = segments[index];
    if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(value);
    else if (part !== value) return null;
  }
  return params;
}
function specificity(path) {
  return splitPath(path).map((part) => part.startsWith(":") ? 0 : 1);
}
function compareSpecificity(a, b) {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const diff = (b[index] ?? 0) - (a[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
function routeEntries(mount) {
  const deps = runtime();
  const entries = [];
  for (const adapter of deps.adapters) {
    const owner = adapter.id ? deps.registry.get(adapter.id) ?? null : null;
    for (const route2 of adapter.routes ?? []) if ((route2.mount ?? DEFAULT_MOUNT) === mount) entries.push({ route: route2, owner });
  }
  if (mount === DEFAULT_MOUNT) for (const route2 of BUILTIN_ROUTES) entries.push({ route: route2, owner: null });
  return entries.sort((a, b) => compareSpecificity(specificity(a.route.path), specificity(b.route.path)));
}
async function handleIntegrationsRequest(request, options = {}) {
  const mount = options.mount ?? DEFAULT_MOUNT;
  const segments = [...options.segments ?? []].filter(Boolean);
  const method = request.method.toUpperCase();
  let methodMismatch = false;
  for (const entry of routeEntries(mount)) {
    const params = matchPath(splitPath(entry.route.path), segments);
    if (!params) continue;
    if (entry.route.method !== method) {
      methodMismatch = true;
      continue;
    }
    const owner = await resolveOwner(entry, params);
    if (owner === void 0) return notFound();
    let context;
    if (entry.route.public) {
      context = { params, actor: { id: "anonymous" }, request };
    } else {
      const action = entry.route.action ?? (method === "GET" ? "view" : "edit");
      const actor = await runtime().authorize(request, action, owner);
      if (actor instanceof Response) return actor;
      context = { params, actor, request };
    }
    return entry.route.handler(context);
  }
  return methodMismatch ? fail2("M\xE9todo n\xE3o permitido", 405) : fail2("Rota n\xE3o encontrada", 404);
}
function nextIntegrationsHandlers(mount = DEFAULT_MOUNT) {
  const handle = async (request, context) => {
    const { path } = await context.params;
    return handleIntegrationsRequest(request, { mount, segments: path ?? [] });
  };
  return { GET: handle, POST: handle, PATCH: handle, PUT: handle, DELETE: handle };
}

// src/server/index.ts
function createIntegrationsServer(deps) {
  setRuntime(deps);
  return {
    deps,
    registry: deps.registry,
    getIntegration: (id) => getIntegration(id),
    getIntegrationConfig: (id) => getIntegrationConfig(id),
    handle: handleIntegrationsRequest,
    nextHandlers: nextIntegrationsHandlers
  };
}

export { DEFAULT_MOUNT, ExplorerError, INTEGRATION_AUDIT_ENTITY, IntegrationUpdateError, OpenApiSpecError, RUNNING_STALE_MS, createIntegrationsServer, executeExplorerOperation, getExplorerSpec, getIntegrationDetail, handleIntegrationsRequest, jobsToReschedule, json, fail2 as jsonFail, ok as jsonOk, listIntegrationLogs, listIntegrations, loadOpenApiSpec, nextIntegrationsHandlers, parseOpenApiSpec, resolveExplorerTarget, runIntegrationEnableHook, toCronStateDto, toHealth, updateIntegration };
