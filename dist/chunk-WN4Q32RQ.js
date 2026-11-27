import { runtime } from './chunk-2TOXMUPB.js';

// src/server/store.ts
var INTEGRATION_CACHE_TTL_MS = 3e4;
var cache = null;
var inflight = null;
async function fetchAll() {
  const deps = runtime();
  if (deps.loadConfigs) return deps.loadConfigs();
  await deps.connect();
  const { Integration } = await import('./modules/mongoose/core-models.js');
  const docs = await Integration.find({}).lean();
  return new Map(docs.map((doc) => [doc.integrationId, doc]));
}
async function loadStoredIntegrations() {
  if (process.env.NEXT_PHASE === "phase-production-build") return /* @__PURE__ */ new Map();
  if (cache && Date.now() - cache.at < INTEGRATION_CACHE_TTL_MS) return cache.docs;
  if (!inflight) {
    inflight = fetchAll().then((docs) => {
      cache = { at: Date.now(), docs };
      return docs;
    }).finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
async function loadStoredIntegration(id) {
  const docs = await loadStoredIntegrations();
  return docs.get(id) ?? null;
}
function invalidateStoredIntegrations() {
  cache = null;
}

export { INTEGRATION_CACHE_TTL_MS, invalidateStoredIntegrations, loadStoredIntegration, loadStoredIntegrations };
