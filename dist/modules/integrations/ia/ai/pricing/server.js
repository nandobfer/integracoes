import { parseModelsDevCatalog, isModelsDevProvider, modelsDevPrice } from '../../../../../chunk-JVFCFFJ6.js';
import { commandCodePrice } from '../../../../../chunk-WS46BKNJ.js';
import { reportedListCost, listCostOf, missingCost } from '../../../../../chunk-FAJVP5HB.js';
import '../../../../../chunk-UT6UUYMR.js';
import { deepseekPrice, parseHolidayList, DEEPSEEK_DEFAULT_HOLIDAYS_TEXT } from '../../../../../chunk-S42CNSUA.js';
import { loggerFor } from '../../../../../chunk-2LBP6FIX.js';
import '../../../../../chunk-N7TAZHQI.js';
import '../../../../../chunk-2TOXMUPB.js';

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
    const [{ dbConnect }, { AiPriceCatalog }] = await Promise.all([import('../../../../server/services.js'), import('../../models/AiPriceCatalog.js')]);
    await dbConnect();
    await AiPriceCatalog.updateOne({ source }, { $set: { data, fetchedAt: /* @__PURE__ */ new Date() } }, { upsert: true });
  } catch (error) {
    log().warn({ source, err: errorText(error) }, "[ai] falha ao gravar a c\xF3pia do cat\xE1logo de pre\xE7os");
  }
}
async function storedCopy(source) {
  try {
    const [{ dbConnect }, { AiPriceCatalog }] = await Promise.all([import('../../../../server/services.js'), import('../../models/AiPriceCatalog.js')]);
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
    const [{ getIntegrationConfig }, { debugFetch, integrationDebug }] = await Promise.all([import('../../../../server/config.js'), import('../../../../server/debug.js')]);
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
  const { commandCodePricingCatalog } = await import('../command-code.js');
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
    const { getIntegrationConfig } = await import('../../../../server/config.js');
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
