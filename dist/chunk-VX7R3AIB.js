import { getInternalBaseUrl } from './chunk-62TZ7HHC.js';
import { requireDefinition, serverAdapterFor } from './chunk-UXG6YCBH.js';
import { EXPLORER_INTERNAL_BASE_URL } from './chunk-MIQ6VNEW.js';

// src/server/openapi/adapters.ts
function trimSlash(url) {
  return url.replace(/\/+$/, "");
}
async function resolveExplorerTarget(id, values) {
  const def = await requireDefinition(id);
  const adapter = serverAdapterFor(def)?.explorer;
  if (!def.explorer || !adapter) return { baseUrl: null, authHeaders: {}, hasAdapter: false, authReady: false, clientAuthorization: false };
  let baseUrl;
  if (def.explorer.baseUrlField === EXPLORER_INTERNAL_BASE_URL) {
    baseUrl = await getInternalBaseUrl();
  } else {
    const raw = values[def.explorer.baseUrlField];
    baseUrl = typeof raw === "string" && raw.trim() ? trimSlash(raw.trim()) : null;
    if (baseUrl && def.explorer.originOnly) {
      try {
        baseUrl = new URL(baseUrl).origin;
      } catch {
        baseUrl = null;
      }
    }
  }
  const authHeaders = await adapter.authorize(values) ?? {};
  return { baseUrl, authHeaders, hasAdapter: true, authReady: Object.keys(authHeaders).length > 0, clientAuthorization: adapter.clientAuthorization === true };
}

export { resolveExplorerTarget };
