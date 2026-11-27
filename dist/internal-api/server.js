import { INTERNAL_API_ID } from '../chunk-KUGKQZ7E.js';
import { defineIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { stepSignal, fail, describeFetchError } from '../chunk-T6H7PMPJ.js';
import { getInternalBaseUrl } from '../chunk-6UWZWFFF.js';
import '../chunk-3XECGDTX.js';
import { requireDefinition } from '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import { runtime } from '../chunk-W2OY6UOL.js';
import '../chunk-572SWGSS.js';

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
  const { ApiToken } = await import('../core-models-7FYCDWVG.js');
  const tokens = await ApiToken.countDocuments({ revogadoEm: null });
  emit(tokens > 0 ? "success" : "info", tokens > 0 ? `${tokens} token(s) de sistema ativo(s)` : "Nenhum token de sistema ativo: os endpoints p\xFAblicos recusar\xE3o toda chamada");
  return "API interna documentada e protegida por token";
};
function internalApiServer(extension = {}) {
  return defineIntegrationServer({ id: INTERNAL_API_ID, tester: testInternalApi, explorer: { authorize: () => null, clientAuthorization: true }, ...extension });
}

export { internalApiServer, testInternalApi };
