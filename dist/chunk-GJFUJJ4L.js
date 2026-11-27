import { AiProviderError } from './chunk-VIA2PAW3.js';
import { loggerFor } from './chunk-NH4MSVIR.js';
import { activeApiKeyOf, selectedApiKeysOf } from './chunk-6UWZWFFF.js';
import { isEncryptedSecret } from './chunk-TKNWVJ6Q.js';
import { loadStoredIntegration } from './chunk-LY27AQUQ.js';
import { runtime } from './chunk-W2OY6UOL.js';

// src/integrations/ia/ai/key-rotation.ts
var KEY_FAILURE_STATUSES = [401, 402, 403, 429];
function isKeyFailureStatus(status) {
  return KEY_FAILURE_STATUSES.includes(status);
}
function rotateFrom(list, cursor) {
  if (list.length === 0) return [];
  const start = (cursor % list.length + list.length) % list.length;
  return [...list.slice(start), ...list.slice(0, start)];
}
function keyFailureReason(status) {
  if (status === 401 || status === 403) return "chave recusada";
  if (status === 402) return "sem saldo ou cota";
  if (status === 429) return "limite ou cota";
  return "falha";
}
function keyFailuresMessage(label, failures) {
  const list = failures.map((failure) => `\u201C${failure.name}\u201D (HTTP ${failure.status}, ${keyFailureReason(failure.status)})`).join(", ");
  return `Todas as chaves em uso do ${label} falharam: ${list}.`;
}

// src/integrations/ia/ai/api-keys.ts
var log = () => loggerFor({ module: "ai", feature: "api-keys" });
function decrypt(item) {
  if (!item || !isEncryptedSecret(item.secret)) return null;
  let apiKey;
  try {
    apiKey = runtime().secretBox.decrypt(item.secret);
  } catch {
    return null;
  }
  return apiKey.trim() ? { id: item.id, name: item.name, apiKey } : null;
}
async function getPrimaryAiProviderKey(integrationId) {
  return decrypt(activeApiKeyOf(await loadStoredIntegration(integrationId)));
}
async function getAiProviderKeyById(integrationId, keyId) {
  const stored = await loadStoredIntegration(integrationId);
  return decrypt(stored?.apiKeys?.find((key) => key.id === keyId));
}
async function getAiProviderKeyPool(integrationId) {
  const pool = [];
  for (const item of selectedApiKeysOf(await loadStoredIntegration(integrationId))) {
    const key = decrypt(item);
    if (key) pool.push(key);
    else log().warn({ integrationId, keyId: item.id }, "[ai] chave em uso n\xE3o decifra; fora do rod\xEDzio");
  }
  return pool;
}
var cursors = /* @__PURE__ */ new Map();
function nextKeyOrder(integrationId, pool) {
  const cursor = cursors.get(integrationId) ?? 0;
  cursors.set(integrationId, cursor + 1);
  return rotateFrom(pool, cursor);
}
async function requireAiProviderKeyOrder(integrationId, providerName) {
  const pool = await getAiProviderKeyPool(integrationId);
  if (pool.length === 0) throw new AiProviderError(`${providerName} sem chave de API ativa: cadastre e ative uma chave em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A ${providerName}`);
  return nextKeyOrder(integrationId, pool);
}
var AiKeysExhaustedError = class extends AiProviderError {
  constructor(message, failures, lastKeyId) {
    super(message);
    this.failures = failures;
    this.lastKeyId = lastKeyId;
    this.name = "AiKeysExhaustedError";
  }
  failures;
  lastKeyId;
};
async function attemptKeys(order, label, call) {
  const failures = [];
  for (const key of order) {
    const response = await call(key);
    if (order.length === 1 || !isKeyFailureStatus(response.status)) return { response, key };
    failures.push({ name: key.name, status: response.status });
    log().warn({ label, keyId: key.id, status: response.status }, "[ai] chave falhou; tentando a pr\xF3xima do rod\xEDzio");
    await response.body?.cancel().catch(() => void 0);
  }
  throw new AiKeysExhaustedError(keyFailuresMessage(label, failures), failures, order[order.length - 1].id);
}
async function fetchWithKeyFailover(integrationId, label, call, options = {}) {
  const order = options.keys?.length ? options.keys : await requireAiProviderKeyOrder(integrationId, label);
  return attemptKeys(order, label, call);
}
function isReplayable(body) {
  return body == null || typeof body === "string" || body instanceof ArrayBuffer || ArrayBuffer.isView(body) || body instanceof URLSearchParams;
}
function swapSecret(headers, from, to) {
  if (from === to) return;
  const touched = [];
  headers.forEach((value, name) => {
    if (value.includes(from)) touched.push([name, value.split(from).join(to)]);
  });
  for (const [name, value] of touched) headers.set(name, value);
}
function createKeyFailoverFetch(options) {
  const { order, label } = options;
  if (order.length === 0) throw new AiProviderError(`${label} sem chave de API ativa`);
  const initial = order[0];
  let current = initial;
  const fetchImpl = async (input, init) => {
    const replayable = !(input instanceof Request) && isReplayable(init?.body);
    const attempts = replayable ? [current, ...order.filter((key2) => key2.id !== current.id)] : [current];
    const { response, key } = await attemptKeys(attempts, label, (key2) => {
      const headers = new Headers(init?.headers);
      swapSecret(headers, initial.apiKey, key2.apiKey);
      options.applyKey?.(headers, key2);
      return (options.baseFetch ?? globalThis.fetch)(input, { ...init, headers });
    });
    current = key;
    return response;
  };
  return { fetch: fetchImpl, initialApiKey: initial.apiKey, current: () => current };
}

export { createKeyFailoverFetch, fetchWithKeyFailover, getAiProviderKeyById, getAiProviderKeyPool, getPrimaryAiProviderKey, requireAiProviderKeyOrder };
