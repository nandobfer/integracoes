import { deepseekPrice, parseHolidayList, DEEPSEEK_DEFAULT_HOLIDAYS_TEXT } from './chunk-QZD57BDF.js';
import { loggerFor } from './chunk-NH4MSVIR.js';
import './chunk-W2OY6UOL.js';

// src/integrations/ia/ai/pricing/command-code.ts
var finite = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
function ratesOf(raw) {
  if (!raw || !finite(raw.inputCost) || !finite(raw.outputCost)) return null;
  return {
    inputPerMTok: raw.inputCost,
    outputPerMTok: raw.outputCost,
    cacheReadPerMTok: finite(raw.cacheReadCost) ? raw.cacheReadCost : null,
    cacheWritePerMTok: finite(raw.cacheWriteCost) ? raw.cacheWriteCost : null
  };
}
function commandCodePrice(pricing, catalogAt) {
  if (!pricing) return null;
  const tiers = [];
  for (const tier of pricing.contextTiers ?? []) {
    const rates = ratesOf(tier?.rates);
    if (rates) tiers.push({ maxContext: finite(tier.maxContext) ? tier.maxContext : null, rates });
  }
  tiers.sort((a, b) => (a.maxContext ?? Infinity) - (b.maxContext ?? Infinity));
  if (!tiers.length) {
    const base = ratesOf(pricing);
    if (!base) return null;
    tiers.push({ maxContext: null, rates: base });
  }
  return { source: "command-code-catalog", tiers, catalogAt };
}

// src/integrations/ia/ai/pricing/compute.ts
var PER = 1e6;
var finite2 = (value) => typeof value === "number" && Number.isFinite(value);
var nonNegative = (value) => finite2(value) ? Math.max(0, value) : null;
var roundUsd = (value) => Math.round(value * 1e6) / 1e6;
function totalInputOf(tokens) {
  const input = nonNegative(tokens.input);
  if (input !== null) return input;
  const parts = [tokens.noCache, tokens.cacheRead, tokens.cacheWrite].map(nonNegative);
  return parts.every((part) => part === null) ? null : parts.reduce((sum, part) => sum + (part ?? 0), 0);
}
function tierFor(tiers, contextTokens) {
  if (!tiers.length) return null;
  const index = tiers.findIndex((tier) => tier.maxContext === null || contextTokens <= tier.maxContext);
  const found = index >= 0 ? index : tiers.length - 1;
  return { tier: tiers[found], index: found };
}
function missingCost(reason, source = null) {
  return { usd: null, source, price: null, estimated: false, missingReason: reason };
}
function listCostOf(tokens, price) {
  const input = totalInputOf(tokens);
  const output = nonNegative(tokens.output);
  if (input === null || output === null) return missingCost("O provedor n\xE3o informou os tokens do passo", price.source);
  const picked = tierFor(price.tiers, input);
  if (!picked) return missingCost("Pre\xE7o sem faixas", price.source);
  const { rates } = picked.tier;
  const cacheRead = nonNegative(tokens.cacheRead) ?? 0;
  const cacheWrite = nonNegative(tokens.cacheWrite) ?? 0;
  const noCache = nonNegative(tokens.noCache) ?? Math.max(0, input - cacheRead - cacheWrite);
  const usd = (noCache * rates.inputPerMTok + cacheRead * (rates.cacheReadPerMTok ?? rates.inputPerMTok) + cacheWrite * (rates.cacheWritePerMTok ?? rates.inputPerMTok) + output * rates.outputPerMTok) / PER;
  const label = price.label ?? (picked.index > 0 ? "long-context" : null);
  return {
    usd: roundUsd(usd),
    source: price.source,
    price: { inputPerMTok: rates.inputPerMTok, cacheReadPerMTok: rates.cacheReadPerMTok, cacheWritePerMTok: rates.cacheWritePerMTok, outputPerMTok: rates.outputPerMTok, tier: label, catalogAt: price.catalogAt },
    estimated: false,
    missingReason: null
  };
}
function reportedListCost(listCostUsd, source) {
  if (!finite2(listCostUsd)) return missingCost("A resposta n\xE3o informou o custo de tabela", source);
  return { usd: roundUsd(Math.max(0, listCostUsd)), source, price: null, estimated: false, missingReason: null };
}

// src/integrations/ia/ai/pricing/models-dev.ts
var MODELS_DEV_PROVIDERS = { anthropic: "anthropic", openai: "openai", gemini: "google" };
function isModelsDevProvider(provider) {
  return provider in MODELS_DEV_PROVIDERS;
}
var finite3 = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
function parseModelsDevCatalog(body) {
  const catalog = {};
  if (!body || typeof body !== "object") return catalog;
  for (const [opex, remote] of Object.entries(MODELS_DEV_PROVIDERS)) {
    const models = body[remote]?.models;
    if (!models || typeof models !== "object") continue;
    const costs = {};
    for (const [id, model] of Object.entries(models)) if (model?.cost && finite3(model.cost.input) && finite3(model.cost.output)) costs[id] = model.cost;
    catalog[opex] = costs;
  }
  return catalog;
}
function ratesOf2(cost, base) {
  const input = finite3(cost.input) ? cost.input : base?.inputPerMTok;
  const output = finite3(cost.output) ? cost.output : base?.outputPerMTok;
  if (input === void 0 || output === void 0) return null;
  return {
    inputPerMTok: input,
    outputPerMTok: output,
    cacheReadPerMTok: finite3(cost.cache_read) ? cost.cache_read : base?.cacheReadPerMTok ?? null,
    cacheWritePerMTok: finite3(cost.cache_write) ? cost.cache_write : base?.cacheWritePerMTok ?? null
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
  const base = ratesOf2(cost);
  if (!base) return null;
  const tiers = [];
  const extra = (cost.tiers ?? []).filter((tier) => tier.tier?.type === "context" && finite3(tier.tier.size)).sort((a, b) => a.tier.size - b.tier.size);
  if (extra.length) {
    tiers.push({ maxContext: extra[0].tier.size, rates: base });
    extra.forEach((tier, index) => {
      const rates = ratesOf2(tier, base);
      if (rates) tiers.push({ maxContext: extra[index + 1]?.tier?.size ?? null, rates });
    });
  } else if (cost.context_over_200k) {
    const long = ratesOf2(cost.context_over_200k, base);
    tiers.push({ maxContext: long ? 2e5 : null, rates: base });
    if (long) tiers.push({ maxContext: null, rates: long });
  } else tiers.push({ maxContext: null, rates: base });
  return { source: "models.dev", tiers, catalogAt };
}

// src/integrations/ia/ai/pricing/server.ts
var log = () => loggerFor({ module: "ai", feature: "pricing" });
var PRICE_CATALOG_TIMEOUT_MS = 8e3;
var MODELS_DEV_TTL_MS = 6 * 60 * 6e4;
var PERSIST_EVERY_MS = 60 * 6e4;
var globalStore = globalThis;
var store = () => globalStore.__aiPricingStore ??= { modelsDev: null, persistedAt: /* @__PURE__ */ new Map() };
function resetPricingCacheForTests() {
  globalStore.__aiPricingStore = void 0;
}
var errorText = (error) => error instanceof Error ? error.message : String(error);
function withTimeout(signal, ms) {
  const timeout = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}
async function persistCopy(source, data) {
  const state = store();
  if (Date.now() - (state.persistedAt.get(source) ?? 0) < PERSIST_EVERY_MS) return;
  state.persistedAt.set(source, Date.now());
  try {
    const [{ dbConnect }, { AiPriceCatalog }] = await Promise.all([import('./services-6WFX6XJ4.js'), import('./AiPriceCatalog-I7HLNDS7.js')]);
    await dbConnect();
    await AiPriceCatalog.updateOne({ source }, { $set: { data, fetchedAt: /* @__PURE__ */ new Date() } }, { upsert: true });
  } catch (error) {
    log().warn({ source, err: errorText(error) }, "[ai] falha ao gravar a c\xF3pia do cat\xE1logo de pre\xE7os");
  }
}
async function storedCopy(source) {
  try {
    const [{ dbConnect }, { AiPriceCatalog }] = await Promise.all([import('./services-6WFX6XJ4.js'), import('./AiPriceCatalog-I7HLNDS7.js')]);
    await dbConnect();
    const doc = await AiPriceCatalog.findOne({ source }).lean();
    return doc?.data ? { data: doc.data, at: new Date(doc.fetchedAt).toISOString() } : null;
  } catch (error) {
    log().warn({ source, err: errorText(error) }, "[ai] c\xF3pia do cat\xE1logo de pre\xE7os indispon\xEDvel no banco");
    return null;
  }
}
async function loadModelsDevCatalog(signal, options = {}) {
  const state = store();
  if (!options.fresh && state.modelsDev && Date.now() - state.modelsDev.loadedAt < MODELS_DEV_TTL_MS) return state.modelsDev;
  try {
    const [{ getIntegrationConfig }, { debugFetch, integrationDebug }] = await Promise.all([import('./config-6HB2FVJ4.js'), import('./debug-LSUHE4K3.js')]);
    const { apiUrl } = await getIntegrationConfig("models_dev");
    const res = await debugFetch(integrationDebug("models_dev"), "models.dev", apiUrl, { headers: { Accept: "application/json" }, cache: "no-store", signal: withTimeout(signal, PRICE_CATALOG_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`O models.dev respondeu HTTP ${res.status}`);
    const catalog = parseModelsDevCatalog(await res.json());
    if (!Object.values(catalog).some((models) => models && Object.keys(models).length)) throw new Error("Cat\xE1logo do models.dev sem os provedores esperados");
    const copy = { data: catalog, at: (/* @__PURE__ */ new Date()).toISOString(), loadedAt: Date.now() };
    state.modelsDev = copy;
    void persistCopy("models.dev", catalog);
    return copy;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (state.modelsDev) {
      log().warn({ err: errorText(error) }, "[ai] models.dev indispon\xEDvel; usando o \xFAltimo cat\xE1logo de pre\xE7os lido");
      return state.modelsDev;
    }
    const stored = await storedCopy("models.dev");
    if (stored) {
      log().warn({ err: errorText(error), at: stored.at }, "[ai] models.dev indispon\xEDvel; usando a c\xF3pia do cat\xE1logo de pre\xE7os gravada no banco");
      state.modelsDev = { ...stored, loadedAt: 0 };
      return stored;
    }
    log().warn({ err: errorText(error) }, "[ai] models.dev indispon\xEDvel e sem c\xF3pia anterior: passos sem pre\xE7o");
    return null;
  }
}
async function loadCommandCodePricing(signal) {
  const { commandCodePricingCatalog } = await import('./command-code-UDHXZOL7.js');
  const live = await commandCodePricingCatalog(signal);
  if (live && Object.keys(live.pricing).length) {
    void persistCopy("command-code", live.pricing);
    return { data: live.pricing, at: live.at };
  }
  const stored = await storedCopy("command-code");
  if (stored) log().warn({ at: stored.at }, "[ai] cat\xE1logo do Command Code sem pre\xE7os; usando a c\xF3pia gravada no banco");
  else log().warn("[ai] cat\xE1logo do Command Code indispon\xEDvel e sem c\xF3pia anterior: passos sem pre\xE7o");
  return stored;
}
async function deepseekHolidays() {
  try {
    const { getIntegrationConfig } = await import('./config-6HB2FVJ4.js');
    return parseHolidayList((await getIntegrationConfig("ai_deepseek")).offPeakHolidays ?? DEEPSEEK_DEFAULT_HOLIDAYS_TEXT);
  } catch (error) {
    log().warn({ err: errorText(error) }, "[ai] feriados do DeepSeek indispon\xEDveis: nenhum feriado considerado");
    return /* @__PURE__ */ new Set();
  }
}
function fromPrice(price, reason, source) {
  return { price: (tokens) => price ? listCostOf(tokens, price) : missingCost(reason, source) };
}
async function createStepPricer(input) {
  const { provider, model, signal } = input;
  if (provider === "opencode-go") return { price: (_tokens, _at, billing) => reportedListCost(billing?.listCostUsd, "opencode-go-response") };
  if (provider === "deepseek") {
    const holidays = await deepseekHolidays();
    return {
      price: (tokens, at) => {
        const price = deepseekPrice(model, at, holidays);
        return price ? listCostOf(tokens, price) : missingCost(`O modelo ${model} n\xE3o est\xE1 na tabela oficial do DeepSeek`, "deepseek-table");
      }
    };
  }
  if (provider === "command-code") {
    const catalog = await loadCommandCodePricing(signal);
    if (!catalog) return fromPrice(null, "Cat\xE1logo de pre\xE7os do Command Code indispon\xEDvel", "command-code-catalog");
    return fromPrice(commandCodePrice(catalog.data[model], catalog.at), `O modelo ${model} n\xE3o tem pre\xE7o no cat\xE1logo do Command Code`, "command-code-catalog");
  }
  if (isModelsDevProvider(provider)) {
    const catalog = await loadModelsDevCatalog(signal);
    if (!catalog) return fromPrice(null, "Cat\xE1logo de pre\xE7os do models.dev indispon\xEDvel", "models.dev");
    return fromPrice(modelsDevPrice(catalog.data, provider, model, catalog.at), `O modelo ${model} n\xE3o tem pre\xE7o no models.dev`, "models.dev");
  }
  return fromPrice(null, `O provedor ${provider} n\xE3o tem tabela de pre\xE7o`, null);
}

export { PRICE_CATALOG_TIMEOUT_MS, createStepPricer, loadCommandCodePricing, loadModelsDevCatalog, resetPricingCacheForTests };
