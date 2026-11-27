import { commandCodeStatusMessage, isCommandCodeUpgradeRequired } from './chunk-HYSYY2EW.js';
import { toCommandCodeModels, commandCodeRoute, joinCommandCodeCatalog } from './chunk-EI3FAX2M.js';
import { COMMAND_CODE_API_URL, COMMAND_CODE_USER_AGENT } from './chunk-7WOC3CLC.js';
import { fetchWithKeyFailover, requireAiProviderKeyOrder, createKeyFailoverFetch } from './chunk-PELDLOKP.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { loggerFor } from './chunk-2LBP6FIX.js';
import { debugFetch, integrationDebug } from './chunk-F4GPHRGW.js';

// src/integrations/ia/ai/command-code.ts
var LABEL = "Command Code";
var CATALOG_CACHE_MS = 2 * 6e4;
var COMMAND_CODE_CATALOG_TIMEOUT_MS = 5e3;
var log = () => loggerFor({ module: "ai", provider: "command-code" });
var COMMAND_CODE_PROBE_MODEL = "__opex_probe__";
var catalogCache = null;
function clearCommandCodeCatalogCache() {
  catalogCache = null;
}
function networkError(error) {
  return new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao Command Code: ${error instanceof Error ? error.message : String(error)}`);
}
async function readCatalogList(path, signal) {
  let res;
  try {
    res = await debugFetch(integrationDebug("ai_command_code"), LABEL, `${COMMAND_CODE_API_URL}${path}`, {
      headers: { Accept: "application/json", "User-Agent": COMMAND_CODE_USER_AGENT },
      cache: "no-store",
      signal
    });
  } catch (error) {
    throw networkError(error);
  }
  if (!res.ok) throw new AiProviderError(`O Command Code respondeu HTTP ${res.status} ao listar os modelos`);
  const body = await res.json();
  return Array.isArray(body.data) ? body.data : [];
}
async function loadCatalog(signal, fresh = false) {
  if (!fresh && catalogCache && Date.now() - catalogCache.at < CATALOG_CACHE_MS) return catalogCache.list;
  const [routing, client] = await Promise.all([
    readCatalogList("/models", signal),
    readCatalogList("/models?view=client", signal).catch((error) => {
      if (signal?.aborted) throw error;
      log().warn({ err: error instanceof Error ? error.message : String(error) }, "[command-code] vis\xE3o de cliente do cat\xE1logo indispon\xEDvel");
      return [];
    })
  ]);
  const list = joinCommandCodeCatalog(routing, client);
  catalogCache = { at: Date.now(), list };
  return list;
}
async function listCommandCodeModels(signal) {
  return toCommandCodeModels(await loadCatalog(signal, true));
}
async function catalogForGeneration(signal) {
  const timeout = AbortSignal.timeout(COMMAND_CODE_CATALOG_TIMEOUT_MS);
  try {
    return await loadCatalog(signal ? AbortSignal.any([signal, timeout]) : timeout);
  } catch (error) {
    if (signal?.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    if (catalogCache) {
      log().warn({ err: reason }, "[command-code] cat\xE1logo indispon\xEDvel; usando o \xFAltimo cat\xE1logo lido");
      return catalogCache.list;
    }
    log().warn({ err: reason }, "[command-code] cat\xE1logo indispon\xEDvel e sem c\xF3pia anterior");
    return null;
  }
}
async function commandCodePricingCatalog(signal) {
  const list = await catalogForGeneration(signal);
  if (!list) return null;
  const pricing = {};
  for (const model of list) if (model.pricing) pricing[model.id] = model.pricing;
  return { pricing, at: new Date(catalogCache?.at ?? Date.now()).toISOString() };
}
async function commandCodeModelInputs(modelId, signal) {
  const raw = (await catalogForGeneration(signal))?.find((model) => model.id === modelId);
  return raw ? raw.inputModalities ?? ["text"] : null;
}
async function verifyCommandCodeKey(signal, key) {
  let res;
  try {
    const call = (attempt) => debugFetch(integrationDebug("ai_command_code"), LABEL, `${COMMAND_CODE_API_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${attempt.apiKey}`, "Content-Type": "application/json", "User-Agent": COMMAND_CODE_USER_AGENT },
      body: JSON.stringify({ model: COMMAND_CODE_PROBE_MODEL, messages: [{ role: "user", content: "." }], max_tokens: 1 }),
      cache: "no-store",
      signal
    });
    res = (await fetchWithKeyFailover("ai_command_code", LABEL, call, { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw networkError(error);
  }
  if (res.status === 401) throw new AiProviderError(commandCodeStatusMessage(401));
  if (res.status === 403) {
    const body = await res.text().catch(() => "");
    if (isCommandCodeUpgradeRequired(body)) throw new AiProviderError(commandCodeStatusMessage(403, { upgradeRequired: true }));
    return;
  }
  if (res.status >= 500) throw new AiProviderError(`O Command Code respondeu HTTP ${res.status} ao conferir a chave`);
}
function commandCodeFetch() {
  const debug = integrationDebug("ai_command_code");
  return async (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("User-Agent", COMMAND_CODE_USER_AGENT);
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const request = { ...init, headers };
    delete request.next;
    return debugFetch(debug, LABEL, url, request, { body: "(corpo omitido)" });
  };
}
async function createCommandCodeModel(modelId, options = {}) {
  const order = await requireAiProviderKeyOrder("ai_command_code", LABEL);
  const keys = createKeyFailoverFetch({
    order,
    label: LABEL,
    baseFetch: commandCodeFetch(),
    // A rota Messages usa o `x-api-key` da SDK da Anthropic; o Bearer vale em todas as rotas.
    applyKey: (headers, key) => headers.set("Authorization", `Bearer ${key.apiKey}`)
  });
  const currentKeyId = () => keys.current().id;
  const catalog = await catalogForGeneration(options.signal);
  const raw = catalog?.find((item) => item.id === modelId);
  if (!raw) log().warn({ model: modelId, catalog: catalog !== null }, "[command-code] modelo sem rota no cat\xE1logo; usando a rota pelo id");
  const { api, baseURL } = commandCodeRoute(raw ?? { id: modelId, endpoints: null });
  const common = { apiKey: keys.initialApiKey, baseURL, fetch: keys.fetch };
  if (api === "responses") {
    const { createOpenAI } = await import('@ai-sdk/openai');
    return { model: createOpenAI(common).responses(modelId), currentKeyId };
  }
  if (api === "messages") {
    const { createAnthropic } = await import('@ai-sdk/anthropic');
    return { model: createAnthropic(common)(modelId), currentKeyId };
  }
  const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible');
  return { model: createOpenAICompatible({ ...common, name: "commandCode", includeUsage: true })(modelId), currentKeyId };
}

export { COMMAND_CODE_CATALOG_TIMEOUT_MS, COMMAND_CODE_PROBE_MODEL, clearCommandCodeCatalogCache, commandCodeModelInputs, commandCodePricingCatalog, createCommandCodeModel, listCommandCodeModels, verifyCommandCodeKey };
