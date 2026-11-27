import { isAiSdkReasoningLevel } from './chunk-TLIEMDQT.js';
import { COMMAND_CODE_API_URL, COMMAND_CODE_USER_AGENT } from './chunk-BNFIYF3U.js';
import { fetchWithKeyFailover, requireAiProviderKeyOrder, createKeyFailoverFetch } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { loggerFor } from './chunk-NH4MSVIR.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';

// src/integrations/ia/ai/command-code-errors.ts
function commandCodeStatusMessage(status, options = {}) {
  if (status === 401) return "O Command Code recusou a chave (HTTP 401): confira a chave em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A Command Code";
  if (status === 402) return "Sem cr\xE9ditos no Command Code (HTTP 402): adicione cr\xE9ditos ou confira o plano no Studio";
  if (status === 403 && options.upgradeRequired) return "O plano do Command Code n\xE3o tem acesso \xE0 API (HTTP 403, upgrade_required): o plano Go n\xE3o usa a Provider API; troque para GOAT, Pro, Max, Team ou Provider";
  if (status === 403) return "O Command Code negou acesso ao modelo (HTTP 403): o modelo pode exigir um plano superior; escolha outro modelo ou use cr\xE9ditos pay-as-you-go";
  if (status === 429) return "Limite de uso do Command Code atingido (HTTP 429): aguarde a janela de 5 horas ou semanal, ou adicione cr\xE9ditos extras (/extra)";
  return null;
}
function isCommandCodeUpgradeRequired(body) {
  return /upgrade_required/i.test(body);
}

// src/integrations/ia/ai/command-code-models.ts
var COMMAND_CODE_APIS = ["chat-completions", "responses", "messages"];
var ENDPOINT_PATHS = {
  "chat-completions": "/chat/completions",
  responses: "/responses",
  messages: "/messages"
};
var finite = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
var text = (value) => typeof value === "string" && value.trim() ? value.trim() : null;
var strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : null;
function joinCommandCodeCatalog(routing, client) {
  const byId = /* @__PURE__ */ new Map();
  for (const item of client) if (typeof item?.id === "string") byId.set(item.id, item);
  const ids = /* @__PURE__ */ new Set();
  const result = [];
  const push = (id, route) => {
    if (ids.has(id)) return;
    ids.add(id);
    const info = byId.get(id);
    result.push({
      id,
      name: text(info?.display?.label) ?? text(route?.name) ?? text(info?.name),
      contextLength: finite(route?.context_length) ?? finite(info?.context_length),
      endpoints: strings(route?.supported_endpoints),
      group: text(info?.display?.group),
      inputModalities: strings(info?.inputModalities),
      reasoningEfforts: strings(info?.reasoningEfforts) ?? [],
      inputCost: finite(info?.pricing?.inputCost),
      outputCost: finite(info?.pricing?.outputCost),
      pricing: info?.pricing && typeof info.pricing === "object" ? info.pricing : null
    });
  };
  for (const item of routing) if (typeof item?.id === "string") push(item.id, item);
  for (const item of client) if (typeof item?.id === "string") push(item.id, void 0);
  return result;
}
function apisOf(raw) {
  if (raw?.endpoints) return COMMAND_CODE_APIS.filter((api) => raw.endpoints.includes(ENDPOINT_PATHS[api]));
  if (raw && /^claude-/i.test(raw.id)) return ["messages"];
  return ["chat-completions"];
}
function commandCodeRoute(raw) {
  return { api: apisOf(raw)[0] ?? "chat-completions", baseURL: COMMAND_CODE_API_URL };
}
function isUsableCommandCodeModel(raw) {
  return apisOf(raw).length > 0;
}
function toCommandCodeModel(raw) {
  return {
    id: raw.id,
    name: raw.name ?? raw.id,
    variants: [...new Set(raw.reasoningEfforts.filter(isAiSdkReasoningLevel))],
    group: raw.group,
    contextWindow: raw.contextLength,
    free: raw.inputCost === 0 && raw.outputCost === 0,
    inputModalities: raw.inputModalities ?? ["text"]
  };
}
function toCommandCodeModels(list) {
  return list.filter(isUsableCommandCodeModel).map(toCommandCodeModel).sort((a, b) => a.id.localeCompare(b.id));
}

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

export { COMMAND_CODE_CATALOG_TIMEOUT_MS, COMMAND_CODE_PROBE_MODEL, clearCommandCodeCatalogCache, commandCodeModelInputs, commandCodePricingCatalog, commandCodeStatusMessage, createCommandCodeModel, listCommandCodeModels, verifyCommandCodeKey };
