import { getAiProviderStatuses, listAiModels } from '../../../../chunk-YBPX7LHD.js';
import '../../../../chunk-DUIMWGV6.js';
import '../../../../chunk-O7Q55WPS.js';
import '../../../../chunk-YVYEI4CN.js';
import '../../../../chunk-SFLLBSKR.js';
import '../../../../chunk-MRYB7BCJ.js';
import '../../../../chunk-YE6A3KUD.js';
import '../../../../chunk-ILVJ7S3Z.js';
import '../../../../chunk-LR5AURSR.js';
import '../../../../chunk-PHUNJHQZ.js';
import '../../../../chunk-Z4JIQ42T.js';
import '../../../../chunk-LSX6M6FI.js';
import '../../../../chunk-XI3JD5BZ.js';
import '../../../../chunk-OAMZWGYO.js';
import '../../../../chunk-HYSYY2EW.js';
import '../../../../chunk-EI3FAX2M.js';
import '../../../../chunk-34WHWZB3.js';
import '../../../../chunk-VFBTFJM5.js';
import '../../../../chunk-HQ366LXI.js';
import '../../../../chunk-7WOC3CLC.js';
import '../../../../chunk-PELDLOKP.js';
import '../../../../chunk-QIZNLTZK.js';
import { AiProviderError } from '../../../../chunk-FH4HXNFN.js';
import { getAiProvider } from '../../../../chunk-JUPN2MWD.js';
import { logger } from '../../../../chunk-2LBP6FIX.js';
import '../../../../chunk-N7TAZHQI.js';
import '../../../../chunk-PQIJLOEC.js';
import '../../../../chunk-G4XK5KMJ.js';
import '../../../../chunk-F4GPHRGW.js';
import { describeFetchError } from '../../../../chunk-Z22ZR6DJ.js';
import '../../../../chunk-62TZ7HHC.js';
import '../../../../chunk-3I6XUUYS.js';
import '../../../../chunk-OACSSSDB.js';
import '../../../../chunk-UWQZKCPX.js';
import '../../../../chunk-UXG6YCBH.js';
import '../../../../chunk-WN4Q32RQ.js';
import '../../../../chunk-2TOXMUPB.js';
import '../../../../chunk-MIQ6VNEW.js';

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
    const { getOpencodeInfo } = await import('./opencode.js');
    await getOpencodeInfo(signal);
    return;
  }
  if (providerId === "opencode-go") {
    const { verifyOpencodeGoKey } = await import('./opencode-go.js');
    await verifyOpencodeGoKey(signal);
    return;
  }
  if (providerId === "command-code") {
    const { verifyCommandCodeKey } = await import('./command-code.js');
    await verifyCommandCodeKey(signal);
    return;
  }
  await listAiModels(providerId, { fresh: true, signal });
}
function refreshStatus(providerId) {
  if (refreshing.has(providerId)) return;
  refreshing.add(providerId);
  const { integrationId } = getAiProvider(providerId);
  void import('../../../server/test-runner.js').then(({ runIntegrationTest }) => runIntegrationTest(integrationId, { source: "scheduler" })).catch((error) => logger.warn({ err: error, integrationId }, "[ai] Falha ao regravar o status do provedor")).finally(() => refreshing.delete(providerId));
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
