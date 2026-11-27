import { fetchWithTimeout, isTimeoutError, readLimitedText } from './chunk-MKP27QKB.js';
import { parseOpenApiSpec, OpenApiSpecError } from './chunk-NI2G532Q.js';

// src/server/openapi/spec-source.ts
var SPEC_FETCH_TIMEOUT_MS = 1e4;
var SPEC_MAX_BYTES = 5 * 1024 * 1024;
var SPEC_CACHE_TTL_MS = 10 * 6e4;
var HTML_MAX_BYTES = 512 * 1024;
var cache = /* @__PURE__ */ new Map();
function clearSpecCache() {
  cache.clear();
}
function findSpecUrlCandidates(text, pageUrl) {
  const found = [];
  const patterns = [
    /\burl\s*:\s*["'`]([^"'`]+)["'`]/g,
    // SwaggerUIBundle({ url: "/openapi.json" })
    /\bspec-url\s*=\s*["']([^"']+)["']/g,
    // <redoc spec-url="...">
    /\bdata-url\s*=\s*["']([^"']+)["']/g
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[1].trim();
      if (!raw || raw.startsWith("javascript:")) continue;
      try {
        found.push(new URL(raw, pageUrl).toString());
      } catch {
      }
    }
  }
  return Array.from(new Set(found));
}
function siblingSpecUrls(pageUrl) {
  const url = new URL(pageUrl);
  const dir = url.pathname.replace(/\/[^/]*$/, "/");
  const out = /* @__PURE__ */ new Set();
  for (const base of [dir, "/"]) {
    for (const name of ["openapi.json", "swagger.json", "v3/api-docs"]) out.add(new URL(`${base}${name}`, url.origin).toString());
  }
  return Array.from(out);
}
async function fetchText(url, maxBytes) {
  let response;
  try {
    response = await fetchWithTimeout(url, { headers: { Accept: "application/json, text/html;q=0.9, */*;q=0.5" } }, SPEC_FETCH_TIMEOUT_MS);
  } catch (error) {
    if (isTimeoutError(error)) throw new OpenApiSpecError("A documenta\xE7\xE3o n\xE3o respondeu em 10 segundos");
    throw new OpenApiSpecError("N\xE3o foi poss\xEDvel acessar a documenta\xE7\xE3o (falha de rede)");
  }
  if (!response.ok) throw new OpenApiSpecError(`A documenta\xE7\xE3o respondeu HTTP ${response.status}`);
  const { text, truncated } = await readLimitedText(response, maxBytes);
  if (truncated) throw new OpenApiSpecError("A especifica\xE7\xE3o excede o limite de 5 MB");
  return { url: response.url || url, contentType: response.headers.get("content-type") ?? "", text };
}
function tryParseJson(text) {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith("{")) return void 0;
  try {
    return JSON.parse(trimmed);
  } catch {
    return void 0;
  }
}
async function trySpecAt(url) {
  try {
    const fetched = await fetchText(url, SPEC_MAX_BYTES);
    const json = tryParseJson(fetched.text);
    if (json === void 0) return null;
    return { spec: parseOpenApiSpec(json), specUrl: fetched.url, fetchedAt: (/* @__PURE__ */ new Date()).toISOString() };
  } catch (error) {
    if (error instanceof OpenApiSpecError && /Swagger/.test(error.message)) throw error;
    return null;
  }
}
async function loadOpenApiSpec(swaggerUrl, options = {}) {
  const cached = cache.get(swaggerUrl);
  if (!options.refresh && cached && Date.now() - cached.at < SPEC_CACHE_TTL_MS) return cached.value;
  const first = await fetchText(swaggerUrl, SPEC_MAX_BYTES);
  const json = tryParseJson(first.text);
  let loaded = null;
  if (json !== void 0) {
    loaded = { spec: parseOpenApiSpec(json), specUrl: first.url, fetchedAt: (/* @__PURE__ */ new Date()).toISOString() };
  } else if (/html|javascript/i.test(first.contentType) || /<html|SwaggerUIBundle/i.test(first.text.slice(0, HTML_MAX_BYTES))) {
    const html = first.text.slice(0, HTML_MAX_BYTES);
    const candidates = findSpecUrlCandidates(html, first.url);
    if (/swagger-initializer\.js/.test(html)) {
      try {
        const initializer = await fetchText(new URL("swagger-initializer.js", first.url).toString(), HTML_MAX_BYTES);
        candidates.push(...findSpecUrlCandidates(initializer.text, initializer.url));
      } catch {
      }
    }
    candidates.push(...siblingSpecUrls(first.url));
    for (const candidate of Array.from(new Set(candidates))) {
      loaded = await trySpecAt(candidate);
      if (loaded) break;
    }
  }
  if (!loaded) throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x");
  cache.set(swaggerUrl, { at: Date.now(), value: loaded });
  return loaded;
}

export { SPEC_FETCH_TIMEOUT_MS, SPEC_MAX_BYTES, clearSpecCache, findSpecUrlCandidates, loadOpenApiSpec };
