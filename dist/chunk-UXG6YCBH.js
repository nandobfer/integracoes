import { runtime } from './chunk-2TOXMUPB.js';

// src/server/registry-runtime.ts
var DYNAMIC_TTL_MS = 1e4;
var dynamicCache = null;
var dynamicInflight = null;
function invalidateDynamicIntegrations() {
  dynamicCache = null;
}
async function loadDynamic() {
  const deps = runtime();
  const extra = [];
  for (const adapter of deps.adapters) {
    if (!adapter.dynamicChildren) continue;
    try {
      extra.push(...await adapter.dynamicChildren());
    } catch (error) {
      deps.logger.warn({ err: error instanceof Error ? error.message : error, adapter: adapter.id ?? adapter.kind }, "[integrations] Falha ao carregar integra\xE7\xF5es din\xE2micas");
    }
  }
  return deps.registry.withDynamic(extra);
}
async function activeRegistry() {
  const deps = runtime();
  if (!deps.adapters.some((adapter) => adapter.dynamicChildren)) return deps.registry;
  if (process.env.NEXT_PHASE === "phase-production-build") return deps.registry;
  if (dynamicCache && Date.now() - dynamicCache.at < DYNAMIC_TTL_MS) return dynamicCache.registry;
  if (!dynamicInflight) {
    dynamicInflight = loadDynamic().then((registry) => {
      dynamicCache = { at: Date.now(), registry };
      return registry;
    }).finally(() => {
      dynamicInflight = null;
    });
  }
  return dynamicInflight;
}
async function getDefinition(id) {
  return runtime().registry.get(id) ?? (await activeRegistry()).get(id);
}
async function requireDefinition(id) {
  const def = await getDefinition(id);
  if (!def) throw new Error(`Integra\xE7\xE3o desconhecida: ${id}`);
  return def;
}
function serverAdapterFor(def) {
  const adapters = runtime().adapters;
  return adapters.find((adapter) => adapter.id === def.id) ?? (def.kind ? adapters.find((adapter) => adapter.kind === def.kind && !adapter.id) : void 0);
}

export { activeRegistry, getDefinition, invalidateDynamicIntegrations, requireDefinition, serverAdapterFor };
