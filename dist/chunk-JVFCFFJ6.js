import { MODELS_DEV_DEFAULT_CATALOG_URL } from './chunk-UT6UUYMR.js';

// src/integrations/ia/ai/pricing/models-dev.ts
var MODELS_DEV_DEFAULT_URL = MODELS_DEV_DEFAULT_CATALOG_URL;
var MODELS_DEV_PROVIDERS = { anthropic: "anthropic", openai: "openai", gemini: "google" };
function isModelsDevProvider(provider) {
  return provider in MODELS_DEV_PROVIDERS;
}
var finite = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
function parseModelsDevCatalog(body) {
  const catalog = {};
  if (!body || typeof body !== "object") return catalog;
  for (const [opex, remote] of Object.entries(MODELS_DEV_PROVIDERS)) {
    const models = body[remote]?.models;
    if (!models || typeof models !== "object") continue;
    const costs = {};
    for (const [id, model] of Object.entries(models)) if (model?.cost && finite(model.cost.input) && finite(model.cost.output)) costs[id] = model.cost;
    catalog[opex] = costs;
  }
  return catalog;
}
function ratesOf(cost, base) {
  const input = finite(cost.input) ? cost.input : base?.inputPerMTok;
  const output = finite(cost.output) ? cost.output : base?.outputPerMTok;
  if (input === void 0 || output === void 0) return null;
  return {
    inputPerMTok: input,
    outputPerMTok: output,
    cacheReadPerMTok: finite(cost.cache_read) ? cost.cache_read : base?.cacheReadPerMTok ?? null,
    cacheWritePerMTok: finite(cost.cache_write) ? cost.cache_write : base?.cacheWritePerMTok ?? null
  };
}
function lookup(models, model) {
  const id = model.trim();
  const candidates = [id, id.replace(/^models\//, ""), id.replace(/-\d{8}$/, ""), id.replace(/-\d{4}-\d{2}-\d{2}$/, "")];
  for (const candidate of candidates) if (models[candidate]) return models[candidate];
  return null;
}
function modelsDevPrice(catalog, provider, model, catalogAt) {
  if (!isModelsDevProvider(provider)) return null;
  const models = catalog[provider];
  const cost = models ? lookup(models, model) : null;
  if (!cost) return null;
  const base = ratesOf(cost);
  if (!base) return null;
  const tiers = [];
  const extra = (cost.tiers ?? []).filter((tier) => tier.tier?.type === "context" && finite(tier.tier.size)).sort((a, b) => a.tier.size - b.tier.size);
  if (extra.length) {
    tiers.push({ maxContext: extra[0].tier.size, rates: base });
    extra.forEach((tier, index) => {
      const rates = ratesOf(tier, base);
      if (rates) tiers.push({ maxContext: extra[index + 1]?.tier?.size ?? null, rates });
    });
  } else if (cost.context_over_200k) {
    const long = ratesOf(cost.context_over_200k, base);
    tiers.push({ maxContext: long ? 2e5 : null, rates: base });
    if (long) tiers.push({ maxContext: null, rates: long });
  } else tiers.push({ maxContext: null, rates: base });
  return { source: "models.dev", tiers, catalogAt };
}

export { MODELS_DEV_DEFAULT_URL, MODELS_DEV_PROVIDERS, isModelsDevProvider, modelsDevPrice, parseModelsDevCatalog };
