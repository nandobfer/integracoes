import { INTEGRATION_AUDIT_ENTITY } from './chunk-OIBOZQOC.js';
import { resolveExplorerTarget } from './chunk-VX7R3AIB.js';
import { loadOpenApiSpec } from './chunk-TWNKD5KK.js';
import { fetchWithTimeout, isTimeoutError, readLimitedText } from './chunk-MKP27QKB.js';
import { isMutatingMethod } from './chunk-LR4BEZ2D.js';
import { integrationDebug } from './chunk-F4GPHRGW.js';
import { getIntegration } from './chunk-62TZ7HHC.js';
import { maskSensitive } from './chunk-3I6XUUYS.js';
import { requireDefinition } from './chunk-UXG6YCBH.js';
import { runtime } from './chunk-2TOXMUPB.js';

// src/server/openapi/explorer-service.ts
var EXPLORE_TIMEOUT_MS = 3e4;
var EXPLORE_MAX_RESPONSE_BYTES = 1024 * 1024;
var DEBUG_BODY_PREVIEW = 4e3;
var FORBIDDEN_HEADERS = /* @__PURE__ */ new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "host",
  "content-length",
  "connection",
  "transfer-encoding",
  "x-sap-authorization"
]);
var EXPOSED_RESPONSE_HEADERS = ["content-type", "content-length", "date", "location", "x-request-id", "retry-after", "etag", "cache-control"];
var ExplorerError = class extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.name = "ExplorerError";
  }
  status;
};
async function requireSwaggerUrl(id) {
  const resolved = await getIntegration(id);
  if (!resolved.swaggerUrl) throw new ExplorerError("Cadastre a Documenta\xE7\xE3o Swagger (OpenAPI) da integra\xE7\xE3o para explorar", 409);
  return resolved.swaggerUrl;
}
function effectiveBaseUrl(adapterBase, servers, specUrl) {
  if (adapterBase) return adapterBase;
  const server = servers.find((s) => !s.includes("{"));
  try {
    if (server) return new URL(server, specUrl).toString().replace(/\/+$/, "");
    return new URL(specUrl).origin;
  } catch {
    return new URL(specUrl).origin;
  }
}
async function getExplorerSpec(id, options = {}) {
  const swaggerUrl = await requireSwaggerUrl(id);
  const loaded = await loadOpenApiSpec(swaggerUrl, options);
  const resolved = await getIntegration(id);
  const target = await resolveExplorerTarget(id, resolved.values);
  return {
    spec: loaded.spec,
    specUrl: loaded.specUrl,
    baseUrl: effectiveBaseUrl(target.baseUrl, loaded.spec.servers, loaded.specUrl),
    auth: target.hasAdapter ? (await requireDefinition(id)).explorer?.authLabel ?? null : null,
    authReady: target.authReady,
    clientAuthorization: target.clientAuthorization,
    fetchedAt: loaded.fetchedAt
  };
}
function buildOperationPath(operation, values = {}) {
  const path = operation.path.replace(/\{([^}]+)\}/g, (_match, name) => {
    const value = values[name];
    if (value === void 0 || value === "") throw new ExplorerError(`Informe o par\xE2metro de caminho "${name}"`);
    return encodeURIComponent(value);
  });
  return path;
}
function buildTargetUrl(baseUrl, path, query = {}) {
  const base = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  const url = new URL(path.replace(/^\/+/, ""), base);
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== void 0 && item !== "") url.searchParams.append(key, item);
    }
  }
  return url;
}
function sanitizeClientHeaders(headers = {}, allowAuthorization = false) {
  const out = {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.trim().toLowerCase();
    if (!lower || /[\r\n]/.test(value)) continue;
    if (FORBIDDEN_HEADERS.has(lower) && !(allowAuthorization && lower === "authorization")) continue;
    out[name.trim()] = value;
  }
  return out;
}
function preview(text) {
  return text.length > DEBUG_BODY_PREVIEW ? `${text.slice(0, DEBUG_BODY_PREVIEW)}\u2026 (${text.length} caracteres)` : text;
}
async function executeExplorerOperation(id, input, actorId, signal) {
  const swaggerUrl = await requireSwaggerUrl(id);
  const loaded = await loadOpenApiSpec(swaggerUrl);
  const operation = loaded.spec.operations.find((op) => op.key === input.operation);
  if (!operation) throw new ExplorerError("Opera\xE7\xE3o n\xE3o encontrada na especifica\xE7\xE3o. Recarregue a documenta\xE7\xE3o.", 404);
  const resolved = await getIntegration(id);
  const target = await resolveExplorerTarget(id, resolved.values);
  const baseUrl = effectiveBaseUrl(target.baseUrl, loaded.spec.servers, loaded.specUrl);
  const url = buildTargetUrl(baseUrl, buildOperationPath(operation, input.path), input.query);
  const sameOrigin = target.baseUrl !== null && new URL(target.baseUrl).origin === url.origin;
  const headers = {
    Accept: "application/json, */*;q=0.8",
    // `Authorization` do cliente só quando o adaptador permite (API interna, sem credencial injetada).
    ...sanitizeClientHeaders(input.headers, sameOrigin && target.clientAuthorization),
    ...sameOrigin ? target.authHeaders : {}
  };
  const hasBody = input.body !== void 0 && input.body !== "" && operation.method !== "get" && operation.method !== "head";
  if (hasBody) headers["Content-Type"] = operation.requestBody?.contentType ?? "application/json";
  const dbg = integrationDebug(id);
  const method = operation.method.toUpperCase();
  const secrets = Object.values(target.authHeaders);
  dbg.request(`[explorar] ${method} ${url.pathname}${url.search}`, {
    operation: operation.operationId ?? operation.key,
    headers: maskSensitive(headers, secrets),
    ...hasBody ? { body: preview(input.body) } : {}
  });
  const startedAt = Date.now();
  let response;
  try {
    response = await fetchWithTimeout(
      url.toString(),
      { method, headers, body: hasBody ? input.body : void 0, redirect: "manual" },
      EXPLORE_TIMEOUT_MS,
      signal
    );
  } catch (error) {
    const latencyMs2 = Date.now() - startedAt;
    if (isTimeoutError(error) && !signal?.aborted) {
      dbg.error(`[explorar] ${method} ${url.pathname} \u2192 sem resposta em ${EXPLORE_TIMEOUT_MS / 1e3}s`);
      throw new ExplorerError(`A integra\xE7\xE3o n\xE3o respondeu em ${EXPLORE_TIMEOUT_MS / 1e3} segundos`, 504);
    }
    dbg.error(`[explorar] ${method} ${url.pathname} \u2192 falha de rede ap\xF3s ${latencyMs2} ms`, error);
    throw new ExplorerError("N\xE3o foi poss\xEDvel conectar \xE0 integra\xE7\xE3o", 502);
  }
  const { text, truncated } = await readLimitedText(response, EXPLORE_MAX_RESPONSE_BYTES);
  const latencyMs = Date.now() - startedAt;
  const responseHeaders = {};
  for (const name of EXPOSED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) responseHeaders[name] = value;
  }
  const body = String(maskSensitive(text, secrets));
  const level = response.status >= 400 ? "warn" : "response";
  dbg[level](`[explorar] ${method} ${url.pathname} \u2192 ${response.status} (${latencyMs} ms)`, {
    status: response.status,
    body: preview(body),
    ...truncated ? { truncated: true } : {}
  });
  if (isMutatingMethod(operation.method)) {
    await runtime().audit({
      userId: actorId,
      entidade: INTEGRATION_AUDIT_ENTITY,
      entidadeId: id,
      acao: "ATUALIZAR",
      depois: {
        explorador: `${method} ${operation.path}`,
        operacao: operation.operationId ?? operation.key,
        status: response.status
      }
    });
  }
  return {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
    contentType: response.headers.get("content-type"),
    body,
    truncated,
    latencyMs,
    url: `${url.origin}${url.pathname}${url.search}`
  };
}

export { EXPLORE_MAX_RESPONSE_BYTES, EXPLORE_TIMEOUT_MS, ExplorerError, buildOperationPath, buildTargetUrl, executeExplorerOperation, getExplorerSpec };
