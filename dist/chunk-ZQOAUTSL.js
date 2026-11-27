import { listAnthropicModels } from './chunk-VVQ5U6RC.js';
import { listCommandCodeModels } from './chunk-WUBUOI6L.js';
import { listDeepseekModels } from './chunk-2CPSOOGL.js';
import { listGeminiEmbeddingModels, listGeminiModels } from './chunk-S6UPDDWF.js';
import { listOpenaiEmbeddingModels, listOpenaiModels } from './chunk-HHSBAJ6B.js';
import { listOpencodeGoModels } from './chunk-GAMK5TCA.js';
import { listOpencodeModels, listOpencodeAgents, listOpencodeSkills } from './chunk-C5EDS4SF.js';
import { fetchWithKeyFailover } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { listAiProviders, getAiProvider, isCustomAiProviderId } from './chunk-L4LATXDH.js';
import { dbConnect } from './chunk-NH4MSVIR.js';
import { IntegrationStatus } from './chunk-72BIQCVL.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { getIntegration, isIntegrationConfigured } from './chunk-6UWZWFFF.js';
import { requireDefinition } from './chunk-TKNWVJ6Q.js';

// src/integrations/ia/ai/jev.ts
var JEV_API_URL = "https://api.typesafe.ai/v1";
var LABEL = "JEV";
function toJevModel(raw) {
  return {
    id: raw.name,
    name: raw.name,
    // O JEV não expõe variantes por modelo.
    variants: [],
    group: null,
    contextWindow: null,
    free: false
  };
}
async function listJevModels(signal, key) {
  let res;
  try {
    const call = (attempt) => debugFetch(integrationDebug("ai_jev"), LABEL, `${JEV_API_URL}/models`, {
      headers: { Authorization: `Bearer ${attempt.apiKey}`, Accept: "application/json" },
      cache: "no-store",
      signal
    });
    res = (await fetchWithKeyFailover("ai_jev", LABEL, call, { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao JEV: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.status === 401 || res.status === 403) throw new AiProviderError(`O JEV recusou a API key (HTTP ${res.status})`);
  if (!res.ok) throw new AiProviderError(`O JEV respondeu HTTP ${res.status}`);
  const body = await res.json();
  return (body.models ?? []).map(toJevModel);
}

// src/integrations/ia/ai/catalog.ts
var MODEL_LISTERS = {
  opencode: listOpencodeModels,
  gemini: listGeminiModels,
  anthropic: listAnthropicModels,
  openai: listOpenaiModels,
  deepseek: listDeepseekModels,
  "opencode-go": listOpencodeGoModels,
  "command-code": listCommandCodeModels,
  jev: listJevModels
};
var AI_MODEL_KINDS = ["chat", "embedding"];
var EMBEDDING_MODEL_LISTERS = {
  gemini: listGeminiEmbeddingModels,
  openai: listOpenaiEmbeddingModels
};
var supportsEmbeddingModels = (providerId) => providerId in EMBEDDING_MODEL_LISTERS;
var CACHE_MS = 2 * 6e4;
var cache = /* @__PURE__ */ new Map();
async function cached(key, load, fresh) {
  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}
function clearAiCatalogCache() {
  cache.clear();
}
async function getAiProviderStatuses() {
  await dbConnect();
  const { listCustomProviders } = await import('./server-C4PHSDKH.js');
  await listCustomProviders();
  const providers = listAiProviders();
  const statuses = await IntegrationStatus.find({ integrationId: { $in: providers.map((p) => p.integrationId) } }).lean();
  return Promise.all(
    providers.map(async (provider) => {
      const resolved = await getIntegration(provider.integrationId);
      const configured = isIntegrationConfigured(await requireDefinition(provider.integrationId), resolved);
      const status = statuses.find((item) => item.integrationId === provider.integrationId)?.status;
      return {
        id: provider.id,
        integrationId: provider.integrationId,
        name: provider.name,
        configured,
        connected: configured && (status === "ok" || status === "warn")
      };
    })
  );
}
async function listAiModels(providerId, options = {}) {
  const { version } = await getIntegration(getAiProvider(providerId).integrationId);
  if (options.kind === "embedding") {
    const lister = EMBEDDING_MODEL_LISTERS[providerId];
    if (!lister) return [];
    return cached(`models:embedding:${providerId}:${version}`, () => lister(options.signal), options.fresh === true);
  }
  if (isCustomAiProviderId(providerId)) {
    const { listCustomModels, getCustomProvider } = await import('./server-C4PHSDKH.js');
    const custom = await getCustomProvider(providerId.slice("custom-".length));
    return cached(`models:${providerId}:${version}:${custom?.updatedAt ?? ""}`, () => listCustomModels(providerId, options.signal), options.fresh === true);
  }
  return cached(`models:${providerId}:${version}`, () => MODEL_LISTERS[providerId](options.signal), options.fresh === true);
}
async function listAiAgents(options = {}) {
  const { version } = await getIntegration("ai_opencode");
  return cached(`agents:${version}`, () => listOpencodeAgents(options.signal), options.fresh === true);
}
async function listAiSkills(options = {}) {
  const { version } = await getIntegration("ai_opencode");
  return cached(`skills:${version}`, () => listOpencodeSkills(options.signal), options.fresh === true);
}

export { AI_MODEL_KINDS, clearAiCatalogCache, getAiProviderStatuses, listAiAgents, listAiModels, listAiSkills, listJevModels, supportsEmbeddingModels };
