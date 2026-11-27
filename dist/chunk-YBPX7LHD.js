import { listOpencodeGoModels } from './chunk-DUIMWGV6.js';
import { listGeminiEmbeddingModels, listGeminiModels } from './chunk-SFLLBSKR.js';
import { listJevModels } from './chunk-MRYB7BCJ.js';
import { listOpenaiEmbeddingModels, listOpenaiModels } from './chunk-PHUNJHQZ.js';
import { listOpencodeModels, listOpencodeAgents, listOpencodeSkills } from './chunk-Z4JIQ42T.js';
import { listCommandCodeModels } from './chunk-OAMZWGYO.js';
import { listDeepseekModels } from './chunk-VFBTFJM5.js';
import { listAnthropicModels } from './chunk-HQ366LXI.js';
import { listAiProviders, getAiProvider, isCustomAiProviderId } from './chunk-JUPN2MWD.js';
import { dbConnect } from './chunk-2LBP6FIX.js';
import { IntegrationStatus } from './chunk-PQIJLOEC.js';
import { getIntegration, isIntegrationConfigured } from './chunk-62TZ7HHC.js';
import { requireDefinition } from './chunk-UXG6YCBH.js';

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
  const { listCustomProviders } = await import('./modules/integrations/ia/custom/server.js');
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
    const { listCustomModels, getCustomProvider } = await import('./modules/integrations/ia/custom/server.js');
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

export { AI_MODEL_KINDS, clearAiCatalogCache, getAiProviderStatuses, listAiAgents, listAiModels, listAiSkills, supportsEmbeddingModels };
