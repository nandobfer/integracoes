import { getAiProviderStatuses, listAiModels } from './chunk-ZQOAUTSL.js';
import './chunk-VVQ5U6RC.js';
import './chunk-WUBUOI6L.js';
import './chunk-2CPSOOGL.js';
import './chunk-S6UPDDWF.js';
import './chunk-HHSBAJ6B.js';
import './chunk-GAMK5TCA.js';
import './chunk-TLIEMDQT.js';
import './chunk-BNFIYF3U.js';
import './chunk-C5EDS4SF.js';
import './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { getAiProvider } from './chunk-L4LATXDH.js';
import { logger } from './chunk-NH4MSVIR.js';
import './chunk-72BIQCVL.js';
import './chunk-B6DM3TTL.js';
import './chunk-PW23QMKS.js';
import { describeFetchError } from './chunk-T6H7PMPJ.js';
import './chunk-6UWZWFFF.js';
import './chunk-FNJARSFE.js';
import './chunk-3XECGDTX.js';
import './chunk-TKNWVJ6Q.js';
import './chunk-LY27AQUQ.js';
import './chunk-W2OY6UOL.js';
import './chunk-572SWGSS.js';

// src/integrations/ia/ai/connection.ts
var CONNECTION_PROBE_TIMEOUT_MS = 8e3;
var CONNECTION_READ_PROBE_TIMEOUT_MS = 2e3;
var CONNECTION_PROBE_CACHE_MS = 15e3;
var CONNECTION_PROBE_FAILURE_CACHE_MS = 1500;
var probes = /* @__PURE__ */ new Map();
var refreshing = /* @__PURE__ */ new Set();
function resetAiConnectionProbes() {
  probes.clear();
  refreshing.clear();
}
async function probe(providerId, signal) {
  if (providerId === "opencode") {
    const { getOpencodeInfo } = await import('./opencode-OLHGOJBW.js');
    await getOpencodeInfo(signal);
    return;
  }
  if (providerId === "opencode-go") {
    const { verifyOpencodeGoKey } = await import('./opencode-go-3XJCKW5J.js');
    await verifyOpencodeGoKey(signal);
    return;
  }
  if (providerId === "command-code") {
    const { verifyCommandCodeKey } = await import('./command-code-UDHXZOL7.js');
    await verifyCommandCodeKey(signal);
    return;
  }
  await listAiModels(providerId, { fresh: true, signal });
}
function refreshStatus(providerId) {
  if (refreshing.has(providerId)) return;
  refreshing.add(providerId);
  const { integrationId } = getAiProvider(providerId);
  void import('./test-runner-RP6FCWCT.js').then(({ runIntegrationTest }) => runIntegrationTest(integrationId, { source: "scheduler" })).catch((error) => logger.warn({ err: error, integrationId }, "[ai] Falha ao regravar o status do provedor")).finally(() => refreshing.delete(providerId));
}
async function probeNow(providerId, timeoutMs) {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    await probe(providerId, signal);
    logger.warn({ providerId }, "[ai] Status gravado dizia desconectado, mas o provedor respondeu: status desatualizado");
    refreshStatus(providerId);
    return { configured: true, connected: true, detail: null };
  } catch (error) {
    const detail = error instanceof AiProviderError ? error.message : describeFetchError(error);
    const timedOut = signal.aborted || error instanceof Error && error.name === "TimeoutError";
    return { configured: true, connected: false, detail: detail.slice(0, 300), timedOut };
  }
}
async function confirmAiProviderConnection(providerId, options = {}) {
  const status = (await getAiProviderStatuses()).find((item) => item.id === providerId);
  if (!status?.configured) return { configured: false, connected: false, detail: null };
  if (status.connected) return { configured: true, connected: true, detail: null };
  const timeoutMs = options.timeoutMs ?? CONNECTION_PROBE_TIMEOUT_MS;
  const key = `${providerId}:${timeoutMs}`;
  const hit = probes.get(key);
  if (hit) {
    if (hit.settledAt === null) return hit.result;
    if (Date.now() - hit.settledAt < (hit.ok ? CONNECTION_PROBE_CACHE_MS : CONNECTION_PROBE_FAILURE_CACHE_MS)) return hit.result;
  }
  const entry = { settledAt: null, ok: false, result: probeNow(providerId, timeoutMs) };
  probes.set(key, entry);
  const result = await entry.result;
  entry.settledAt = Date.now();
  entry.ok = result.connected;
  return result;
}

export { CONNECTION_PROBE_CACHE_MS, CONNECTION_PROBE_FAILURE_CACHE_MS, CONNECTION_PROBE_TIMEOUT_MS, CONNECTION_READ_PROBE_TIMEOUT_MS, confirmAiProviderConnection, resetAiConnectionProbes };
