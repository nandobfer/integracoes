import { isAiSdkReasoningLevel } from './chunk-TLIEMDQT.js';
import { OPENCODE_GO_API_URL, OPENCODE_GO_USER_AGENT, OPENCODE_GO_BASE_URL } from './chunk-BNFIYF3U.js';
import { fetchWithKeyFailover, requireAiProviderKeyOrder, createKeyFailoverFetch } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { loggerFor } from './chunk-NH4MSVIR.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { randomUUID } from 'crypto';

// src/integrations/ia/ai/opencode-go-errors.ts
function isOpencodeGoFreeModelId(modelId) {
  return typeof modelId === "string" && /-free$/i.test(modelId.trim());
}
function opencodeGoStatusMessage(status, modelId) {
  if (status === 401) return "O OpenCode Go recusou a chave (HTTP 401): confira a chave oc_sk_\u2026 em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A OpenCode Go";
  if (status === 403 && isOpencodeGoFreeModelId(modelId))
    return `O OpenCode Go recusou o modelo gratuito ${modelId.trim()} (HTTP 403): modelos gratuitos (*-free) podem funcionar s\xF3 dentro do OpenCode; escolha um modelo pago do plano Go`;
  if (status === 403) return "O OpenCode Go negou acesso ao modelo (HTTP 403): confira o plano e, para DeepSeek V4.1 Flash e V4 Pro, habilite a regi\xE3o Global em Settings \u203A Privacy do OpenCode";
  if (status === 429) return "Limite do plano OpenCode Go atingido (HTTP 429): aguarde a janela de 5 horas, semanal ou mensal, ou habilite o Extra Usage no OpenCode";
  return null;
}

// src/integrations/ia/ai/opencode-go-models.ts
var OPENCODE_GO_APIS = ["chat-completions", "responses", "messages", "generate-content"];
var OPENCODE_GO_API_BASES = {
  "chat-completions": `${OPENCODE_GO_BASE_URL}/openai/v1`,
  responses: `${OPENCODE_GO_BASE_URL}/openai/v1`,
  messages: `${OPENCODE_GO_BASE_URL}/anthropic/v1`,
  "generate-content": `${OPENCODE_GO_BASE_URL}/google/v1beta`
};
function isOpencodeGoReasoningLevel(value) {
  return isAiSdkReasoningLevel(value);
}
function opencodeGoMonthlyAllowances(list, product) {
  const allowances = /* @__PURE__ */ new Map();
  for (const raw of list) {
    if (typeof raw?.id !== "string") continue;
    const value = raw.go?.monthly_usage?.[product];
    allowances.set(raw.id, typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
  }
  return allowances;
}
function opencodeGoRoute(raw) {
  const api = OPENCODE_GO_APIS.find((candidate) => raw?.api?.[candidate]) ?? "chat-completions";
  const declared = raw?.api?.[api]?.base_url?.replace(/\/+$/, "");
  const baseURL = declared && declared.startsWith(`${OPENCODE_GO_BASE_URL}/`) ? declared : OPENCODE_GO_API_BASES[api];
  return { api, baseURL };
}
function isUsableOpencodeGoModel(raw) {
  if (raw.type && raw.type !== "chat") return false;
  if (!raw.api) return true;
  return OPENCODE_GO_APIS.some((api) => raw.api?.[api]);
}
var price = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
function toOpencodeGoModel(raw) {
  const efforts = raw.capabilities?.reasoning?.supported === false ? [] : (raw.capabilities?.reasoning?.effort ?? []).filter(isOpencodeGoReasoningLevel);
  const input = price(raw.cost?.text?.input?.price);
  const output = price(raw.cost?.text?.output?.price);
  const group = raw.canonical_id?.includes("/") ? raw.canonical_id.split("/")[0] : null;
  return {
    id: raw.id,
    name: raw.name || raw.id,
    variants: [...new Set(efforts)],
    group,
    contextWindow: typeof raw.limit?.context === "number" ? raw.limit.context : null,
    free: /-free$/i.test(raw.id) || input === 0 && output === 0,
    inputModalities: raw.modalities?.input ?? ["text"]
  };
}
function toOpencodeGoModels(list) {
  return list.filter((raw) => typeof raw?.id === "string" && isUsableOpencodeGoModel(raw)).map(toOpencodeGoModel).sort((a, b) => a.id.localeCompare(b.id));
}

// src/integrations/ia/ai/provider-cost.ts
var numberOrNull = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
function findOpencodeGoCost(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return null;
  const record = value;
  const opencode = record.opencode;
  if (opencode && typeof opencode === "object" && "billing_source" in opencode) {
    const meta = opencode;
    const cost = numberOrNull(record.cost);
    const allowance = numberOrNull(meta.allowance);
    const costUsd = cost === null && allowance === null ? null : (cost ?? 0) + (allowance ?? 0);
    return {
      costUsd,
      billing: { source: typeof meta.billing_source === "string" ? meta.billing_source : null, allowanceUsd: allowance, listCostUsd: numberOrNull(meta.list_cost) }
    };
  }
  for (const child of Array.isArray(value) ? value : Object.values(record)) {
    const found = findOpencodeGoCost(child, depth + 1);
    if (found) return found;
  }
  return null;
}
var addNullable = (a, b) => a === null && b === null ? null : (a ?? 0) + (b ?? 0);
function addStepCost(a, b) {
  if (!a) return b;
  if (!b) return a;
  const billing = a.billing || b.billing ? {
    source: b.billing?.source ?? a.billing?.source ?? null,
    allowanceUsd: addNullable(a.billing?.allowanceUsd ?? null, b.billing?.allowanceUsd ?? null),
    listCostUsd: addNullable(a.billing?.listCostUsd ?? null, b.billing?.listCostUsd ?? null)
  } : null;
  return { costUsd: addNullable(a.costUsd, b.costUsd), billing };
}
function opencodeSessionStepCost(providerMetadata) {
  const meta = providerMetadata?.opencode;
  const cost = numberOrNull(meta?.cost);
  return cost === null ? null : { costUsd: cost, billing: null };
}
function createOpencodeGoCostScanner(onCost) {
  let buffer = "";
  let full = "";
  let sse = false;
  const parse = (payload) => {
    try {
      const found = findOpencodeGoCost(JSON.parse(payload));
      if (found) onCost(found);
    } catch {
    }
  };
  const scanLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    sse = true;
    full = "";
    const payload = trimmed.slice(5).trim();
    if (payload && payload !== "[DONE]" && payload.includes("billing_source")) parse(payload);
  };
  return {
    push(text) {
      if (!sse && full.length < 5e6) full += text;
      buffer += text;
      let index = buffer.indexOf("\n");
      while (index >= 0) {
        scanLine(buffer.slice(0, index));
        buffer = buffer.slice(index + 1);
        index = buffer.indexOf("\n");
      }
    },
    end() {
      if (buffer.trim()) scanLine(buffer);
      if (!sse && full.includes("billing_source")) parse(full);
      buffer = "";
      full = "";
    }
  };
}

// src/integrations/ia/ai/opencode-go.ts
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

export { OPENCODE_GO_CATALOG_TIMEOUT_MS, OPENCODE_GO_PROBE_MODEL, addStepCost, clearOpencodeGoCatalogCache, createOpencodeGoModel, isOpencodeGoReasoningLevel, listOpencodeGoModels, opencodeGoAllowances, opencodeGoModelInputs, opencodeGoStatusMessage, opencodeSessionStepCost, verifyOpencodeGoKey };
