import { scheduleSignature } from './chunk-IBDQQWD7.js';
import { createAuditContext } from './chunk-G4XK5KMJ.js';
import { getIntegration, isIntegrationConfigured, buildResolvedIntegration, managedSwaggerUrl } from './chunk-62TZ7HHC.js';
import { isCardManagedField, findMissingConditionalField } from './chunk-OACSSSDB.js';
import { SecretBoxKeyError } from './chunk-UWQZKCPX.js';
import { activeRegistry, requireDefinition, serverAdapterFor } from './chunk-UXG6YCBH.js';
import { loadStoredIntegration, invalidateStoredIntegrations } from './chunk-WN4Q32RQ.js';
import { runtime } from './chunk-2TOXMUPB.js';
import { defaultSwaggerUrl, isActivatable } from './chunk-MIQ6VNEW.js';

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
  return import('./modules/mongoose/core-models.js');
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
        const { rescheduleJobs } = await import('./modules/server/scheduler.js');
        await rescheduleJobs(affected);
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

export { INTEGRATION_AUDIT_ENTITY, IntegrationUpdateError, RUNNING_STALE_MS, getIntegrationDetail, jobsToReschedule, listIntegrationLogs, listIntegrations, runIntegrationEnableHook, toCronStateDto, toHealth, updateIntegration };
