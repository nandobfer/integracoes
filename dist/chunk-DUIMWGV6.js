import { createOpencodeGoCostScanner, addStepCost } from './chunk-O7Q55WPS.js';
import { toOpencodeGoModels, opencodeGoMonthlyAllowances, opencodeGoRoute } from './chunk-YVYEI4CN.js';
import { opencodeGoStatusMessage } from './chunk-XI3JD5BZ.js';
import { OPENCODE_GO_API_URL, OPENCODE_GO_USER_AGENT } from './chunk-7WOC3CLC.js';
import { fetchWithKeyFailover, requireAiProviderKeyOrder, createKeyFailoverFetch } from './chunk-PELDLOKP.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { loggerFor } from './chunk-2LBP6FIX.js';
import { debugFetch, integrationDebug } from './chunk-F4GPHRGW.js';
import { randomUUID } from 'crypto';

var LABEL = "OpenCode Go";
var CATALOG_CACHE_MS = 2 * 6e4;
var OPENCODE_GO_CATALOG_TIMEOUT_MS = 5e3;
var log = () => loggerFor({ module: "ai", provider: "opencode-go" });
var OPENCODE_GO_PROBE_MODEL = "__opex_probe__";
var catalogCache = null;
function clearOpencodeGoCatalogCache() {
  catalogCache = null;
}
function networkError(error) {
  return new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao OpenCode Go: ${error instanceof Error ? error.message : String(error)}`);
}
async function loadCatalog(signal, fresh = false, key) {
  if (!fresh && catalogCache && Date.now() - catalogCache.at < CATALOG_CACHE_MS) return catalogCache.list;
  const call = (apiKey) => debugFetch(integrationDebug("ai_opencode_go"), LABEL, `${OPENCODE_GO_API_URL}/models`, {
    headers: { Authorization: `Bearer ${apiKey}`, "User-Agent": OPENCODE_GO_USER_AGENT },
    cache: "no-store",
    signal
  });
  let res;
  try {
    res = key ? await call(key) : (await fetchWithKeyFailover("ai_opencode_go", LABEL, (attempt) => call(attempt.apiKey))).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw networkError(error);
  }
  const known = opencodeGoStatusMessage(res.status);
  if (known) throw new AiProviderError(known);
  if (!res.ok) throw new AiProviderError(`O OpenCode Go respondeu HTTP ${res.status} ao listar os modelos`);
  const body = await res.json();
  const list = Array.isArray(body.data) ? body.data : [];
  catalogCache = { at: Date.now(), list };
  return list;
}
async function listOpencodeGoModels(signal) {
  return toOpencodeGoModels(await loadCatalog(signal, true));
}
async function opencodeGoAllowances(product, options = {}) {
  return opencodeGoMonthlyAllowances(await loadCatalog(options.signal, false, options.apiKey), product);
}
async function catalogForGeneration(signal) {
  const timeout = AbortSignal.timeout(OPENCODE_GO_CATALOG_TIMEOUT_MS);
  try {
    return await loadCatalog(signal ? AbortSignal.any([signal, timeout]) : timeout);
  } catch (error) {
    if (signal?.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    if (catalogCache) {
      log().warn({ err: reason }, "[opencode-go] cat\xE1logo indispon\xEDvel; usando o \xFAltimo cat\xE1logo lido");
      return catalogCache.list;
    }
    log().warn({ err: reason }, "[opencode-go] cat\xE1logo indispon\xEDvel e sem c\xF3pia anterior");
    return null;
  }
}
async function opencodeGoModelInputs(modelId, signal) {
  const raw = (await catalogForGeneration(signal))?.find((model) => model.id === modelId);
  return raw ? raw.modalities?.input ?? ["text"] : null;
}
async function verifyOpencodeGoKey(signal, key) {
  let res;
  try {
    const call = (attempt) => debugFetch(
      integrationDebug("ai_opencode_go"),
      LABEL,
      `${OPENCODE_GO_API_URL}/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${attempt.apiKey}`,
          "Content-Type": "application/json",
          "User-Agent": OPENCODE_GO_USER_AGENT,
          "x-opencode-session": `opex-probe-${randomUUID()}`
        },
        body: JSON.stringify({ model: OPENCODE_GO_PROBE_MODEL, messages: [{ role: "user", content: "." }], max_tokens: 1 }),
        cache: "no-store",
        signal
      }
    );
    res = (await fetchWithKeyFailover("ai_opencode_go", LABEL, call, { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw networkError(error);
  }
  if (res.status === 401) throw new AiProviderError(opencodeGoStatusMessage(401));
  if (res.status >= 500) throw new AiProviderError(`O OpenCode Go respondeu HTTP ${res.status} ao conferir a chave`);
}
function meteredBody(body, onCost) {
  const decoder = new TextDecoder();
  const scanner = createOpencodeGoCostScanner(onCost);
  return body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        scanner.push(decoder.decode(chunk, { stream: true }));
        controller.enqueue(chunk);
      },
      flush() {
        scanner.push(decoder.decode());
        scanner.end();
      }
    })
  );
}
function opencodeGoFetch(session, onCost) {
  const debug = integrationDebug("ai_opencode_go");
  return async (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("User-Agent", OPENCODE_GO_USER_AGENT);
    headers.set("x-opencode-session", session);
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const request = { ...init, headers };
    delete request.next;
    const response = await debugFetch(debug, LABEL, url, request, { body: "(corpo omitido)" });
    if (!response.body) return response;
    return new Response(meteredBody(response.body, onCost), { status: response.status, statusText: response.statusText, headers: response.headers });
  };
}
async function createOpencodeGoModel(modelId, options = {}) {
  const order = await requireAiProviderKeyOrder("ai_opencode_go", LABEL);
  const session = options.session?.trim() || `opex-${randomUUID()}`;
  let pending = null;
  const keys = createKeyFailoverFetch({
    order,
    label: LABEL,
    baseFetch: opencodeGoFetch(session, (cost) => {
      pending = addStepCost(pending, cost);
    }),
    // As rotas Messages e Generate Content usam o cabeçalho da própria SDK; o Go exige também o Bearer.
    applyKey: (headers, key) => headers.set("Authorization", `Bearer ${key.apiKey}`)
  });
  const currentKeyId = () => keys.current().id;
  const meter = {
    take() {
      const value = pending;
      pending = null;
      return value;
    }
  };
  const catalog = await catalogForGeneration(options.signal);
  const raw = catalog?.find((item) => item.id === modelId);
  if (!raw) log().warn({ model: modelId, catalog: catalog !== null }, "[opencode-go] modelo sem rota no cat\xE1logo; usando Chat Completions");
  const { api, baseURL } = opencodeGoRoute(raw);
  const common = { apiKey: keys.initialApiKey, baseURL, fetch: keys.fetch };
  if (api === "responses") {
    const { createOpenAI } = await import('@ai-sdk/openai');
    return { model: createOpenAI(common).responses(modelId), meter, currentKeyId };
  }
  if (api === "messages") {
    const { createAnthropic } = await import('@ai-sdk/anthropic');
    return { model: createAnthropic(common)(modelId), meter, currentKeyId };
  }
  if (api === "generate-content") {
    const { createGoogleGenerativeAI } = await import('@ai-sdk/google');
    return { model: createGoogleGenerativeAI(common)(modelId), meter, currentKeyId };
  }
  const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible');
  return { model: createOpenAICompatible({ ...common, name: "opencodeGo", includeUsage: true })(modelId), meter, currentKeyId };
}

export { OPENCODE_GO_CATALOG_TIMEOUT_MS, OPENCODE_GO_PROBE_MODEL, clearOpencodeGoCatalogCache, createOpencodeGoModel, listOpencodeGoModels, opencodeGoAllowances, opencodeGoModelInputs, verifyOpencodeGoKey };
