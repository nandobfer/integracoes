import { INTERNAL_API_ID } from './chunk-JU656WCH.js';
import { defineIntegrationServer } from './chunk-WUBXSXG6.js';
import { stepSignal, fail, describeFetchError } from './chunk-Z22ZR6DJ.js';
import { getInternalBaseUrl } from './chunk-62TZ7HHC.js';
import { requireDefinition } from './chunk-UXG6YCBH.js';
import { runtime } from './chunk-2TOXMUPB.js';

// src/integrations/internal-api/server.ts
var testInternalApi = async ({ emit, signal }) => {
  const def = await requireDefinition(INTERNAL_API_ID);
  const url = `${await getInternalBaseUrl()}${def.managedSwaggerPath ?? ""}`;
  emit("step", `GET ${url}`);
  let res;
  try {
    res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: stepSignal(signal, 2e4) });
  } catch (error) {
    fail(`N\xE3o foi poss\xEDvel chamar a pr\xF3pria API: ${describeFetchError(error)}`);
  }
  if (!res.ok) fail(`A especifica\xE7\xE3o respondeu HTTP ${res.status}`);
  const spec = await res.json().catch(() => null);
  if (!spec?.openapi?.startsWith("3.")) fail("A resposta n\xE3o \xE9 uma especifica\xE7\xE3o OpenAPI 3.x");
  emit("success", `Especifica\xE7\xE3o OpenAPI ${spec.openapi} com ${Object.keys(spec.paths ?? {}).length} caminho(s)`);
  await runtime().connect();
  const { ApiToken } = await import('./modules/mongoose/core-models.js');
  const tokens = await ApiToken.countDocuments({ revogadoEm: null });
  emit(tokens > 0 ? "success" : "info", tokens > 0 ? `${tokens} token(s) de sistema ativo(s)` : "Nenhum token de sistema ativo: os endpoints p\xFAblicos recusar\xE3o toda chamada");
  return "API interna documentada e protegida por token";
};
function internalApiServer(extension = {}) {
  return defineIntegrationServer({ id: INTERNAL_API_ID, tester: testInternalApi, explorer: { authorize: () => null, clientAuthorization: true }, ...extension });
}

export { internalApiServer, testInternalApi };
