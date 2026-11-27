import { isPublicFieldVisible, isConditionMet } from './chunk-OACSSSDB.js';
import { isEncryptedSecret } from './chunk-UWQZKCPX.js';
import { serverAdapterFor, requireDefinition } from './chunk-UXG6YCBH.js';
import { loadStoredIntegration } from './chunk-WN4Q32RQ.js';
import { readEnv, runtime } from './chunk-2TOXMUPB.js';
import { defaultSwaggerUrl } from './chunk-MIQ6VNEW.js';
import { createHash } from 'crypto';

function envFlag(names) {
  const value = readEnv(names)?.toLowerCase();
  return value === "true" || value === "1";
}
function coercePublicValue(field, raw) {
  if (raw === void 0 || raw === null) return void 0;
  switch (field.kind) {
    case "number": {
      const n = typeof raw === "number" ? raw : Number(String(raw).trim());
      return Number.isFinite(n) ? n : void 0;
    }
    case "boolean":
      if (typeof raw === "boolean") return raw;
      return ["true", "1"].includes(String(raw).trim().toLowerCase());
    case "cron-jobs":
      return Array.isArray(raw) ? raw : void 0;
    default: {
      const s = String(raw).trim();
      return s === "" ? void 0 : s;
    }
  }
}
function resolvePublicField(field, stored) {
  if (stored && Object.prototype.hasOwnProperty.call(stored.publicValues ?? {}, field.key)) {
    const fromDb = coercePublicValue(field, stored.publicValues[field.key]);
    return fromDb ?? field.defaultValue;
  }
  const fromEnv = coercePublicValue(field, readEnv(field.env));
  if (fromEnv !== void 0) return fromEnv;
  return field.defaultValue;
}
function resolveSecret(key, env, stored, integrationId, errors) {
  const secretValues = stored?.secretValues ?? {};
  if (stored && Object.prototype.hasOwnProperty.call(secretValues, key)) {
    const box = secretValues[key];
    if (box === null) return { source: "none" };
    if (isEncryptedSecret(box)) {
      try {
        return { value: runtime().secretBox.decrypt(box), source: "db" };
      } catch (error) {
        errors.push(key);
        runtime().logger.error(
          { integrationId, key, err: error instanceof Error ? error.message : error },
          "[integrations] Falha ao descriptografar segredo; usando fallback do .env"
        );
      }
    }
  }
  const fromEnv = readEnv(env);
  return fromEnv ? { value: fromEnv, source: "env" } : { source: "none" };
}
function resolveKeyRingSecret(key, stored, integrationId, errors) {
  const active = activeApiKeyOf(stored);
  if (!active) return { source: "none" };
  if (isEncryptedSecret(active.secret)) {
    try {
      return { value: runtime().secretBox.decrypt(active.secret), source: "db" };
    } catch (error) {
      runtime().logger.error({ integrationId, key, err: error instanceof Error ? error.message : error }, "[integrations] Falha ao descriptografar a chave ativa do chaveiro");
    }
  }
  errors.push(key);
  return { source: "none" };
}
function activeApiKeyOf(stored) {
  if (!stored?.activeApiKeyId) return null;
  return stored.apiKeys?.find((item) => item.id === stored.activeApiKeyId) ?? null;
}
function selectedApiKeysOf(stored) {
  const primary = activeApiKeyOf(stored);
  if (!primary) return [];
  const ids = /* @__PURE__ */ new Set([primary.id, ...stored?.selectedApiKeyIds ?? []]);
  return (stored?.apiKeys ?? []).filter((item) => ids.has(item.id)).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id));
}
function buildResolvedIntegration(def, stored) {
  let values = {};
  for (const field of def.publicFields) values[field.key] = resolvePublicField(field, stored);
  const secretSources = {};
  const secretErrors = [];
  for (const field of def.secretFields) {
    const { value, source } = field.keyRing ? resolveKeyRingSecret(field.key, stored, def.id, secretErrors) : resolveSecret(field.key, field.env, stored, def.id, secretErrors);
    values[field.key] = value;
    secretSources[field.key] = source;
  }
  const adapter = serverAdapterFor(def);
  if (adapter?.resolveValues) values = adapter.resolveValues(values);
  const environment = stored?.environment ?? def.defaultEnvironment;
  const debugMode = stored ? stored.debugMode === true : envFlag(def.debugEnv);
  const version = createHash("sha1").update(JSON.stringify([environment, debugMode, values])).digest("hex").slice(0, 12);
  return {
    id: def.id,
    environment,
    debugMode,
    swaggerUrl: stored?.swaggerUrl?.trim() || void 0,
    values,
    version,
    secretSources,
    secretErrors,
    stored: stored !== null
  };
}
function isIntegrationConfigured(def, resolved) {
  const values = resolved.values;
  const publicOk = def.publicFields.every((field) => {
    if (!field.required || field.group || !isPublicFieldVisible(field, def.publicFields, values)) return true;
    const value = values[field.key];
    return value !== void 0 && value !== null && String(value).trim() !== "";
  });
  const secretsOk = def.secretFields.every((field) => {
    if (field.group || field.managed) return true;
    const required = field.required || field.requiredWhen !== void 0 && isConditionMet(field.requiredWhen, def.publicFields, values);
    return !required || resolved.secretSources[field.key] !== "none" && !resolved.secretErrors.includes(field.key);
  });
  return publicOk && secretsOk;
}
async function safeLoad(id) {
  try {
    return await loadStoredIntegration(id);
  } catch (error) {
    runtime().logger.warn({ integrationId: id, err: error instanceof Error ? error.message : error }, "[integrations] Configura\xE7\xE3o do banco indispon\xEDvel; usando .env");
    return null;
  }
}
async function getIntegration(id) {
  const def = await requireDefinition(id);
  const resolved = buildResolvedIntegration(def, await safeLoad(id));
  const managed = await managedSwaggerUrl(def);
  if (managed) return { ...resolved, swaggerUrl: managed };
  if (!resolved.swaggerUrl) {
    const fallback = defaultSwaggerUrl(def, resolved.values);
    if (fallback) return { ...resolved, swaggerUrl: fallback };
  }
  return resolved;
}
async function managedSwaggerUrl(def) {
  if (!def.managedSwaggerPath) return void 0;
  return `${await getInternalBaseUrl()}${def.managedSwaggerPath}`;
}
async function getIntegrationConfig(id) {
  return (await getIntegration(id)).values;
}
function defaultInternalBaseUrl() {
  const deps = runtime();
  const port = deps.port ?? (deps.env ?? process.env).PORT?.trim() ?? "3100";
  return `http://127.0.0.1:${port || "3100"}`;
}
function appendBasePath(url) {
  const raw = (runtime().basePath ?? "").trim().replace(/^\/+|\/+$/g, "");
  const base = raw ? `/${raw}` : "";
  const trimmed = url.replace(/\/+$/, "");
  if (!base || trimmed.endsWith(base)) return trimmed;
  return `${trimmed}${base}`;
}
var CRONS_INTEGRATION_ID = "crons";
async function getInternalBaseUrl() {
  let configured;
  if (runtime().registry.has(CRONS_INTEGRATION_ID)) {
    const values = await getIntegrationConfig(CRONS_INTEGRATION_ID);
    configured = values.internalBaseUrl?.trim();
  }
  return appendBasePath(configured || defaultInternalBaseUrl());
}

export { CRONS_INTEGRATION_ID, activeApiKeyOf, buildResolvedIntegration, coercePublicValue, defaultInternalBaseUrl, getIntegration, getIntegrationConfig, getInternalBaseUrl, isIntegrationConfigured, managedSwaggerUrl, resolvePublicField, selectedApiKeysOf };
