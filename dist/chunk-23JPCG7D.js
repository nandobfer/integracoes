import { createIntegrationRegistry } from './chunk-FYEERAOY.js';
import { createSecretBox } from './chunk-UWQZKCPX.js';
import { invalidateDynamicIntegrations } from './chunk-UXG6YCBH.js';
import { invalidateStoredIntegrations } from './chunk-WN4Q32RQ.js';
import { setRuntime } from './chunk-2TOXMUPB.js';
import { randomBytes } from 'crypto';

function testSecretBox(key = randomBytes(32).toString("base64")) {
  return createSecretBox({ key: () => key });
}
function memoryLogger() {
  const lines = [];
  const push = (level) => (obj, msg) => {
    lines.push({ level, obj, msg });
  };
  return { lines, info: push("info"), warn: push("warn"), error: push("error"), debug: push("debug") };
}
function memoryRealtime() {
  const events = [];
  return {
    events,
    async trigger(channels, event, payload) {
      events.push({ channels: Array.isArray(channels) ? channels : [channels], event, payload });
    },
    async publishAppEvent(event, payload) {
      events.push({ channels: ["private-app"], event, payload });
    }
  };
}
function createTestRuntime(options) {
  const registry = createIntegrationRegistry({ integrations: options.integrations, basePath: options.basePath });
  const audits = [];
  const logger = memoryLogger();
  const realtime = memoryRealtime();
  let configs = options.configs ?? {};
  const toMap = () => new Map(
    Object.entries(configs).map(([id, value]) => [id, { integrationId: id, environment: "externo", debugMode: false, publicValues: {}, secretValues: {}, ...value }])
  );
  const deps = {
    registry,
    adapters: options.adapters ?? [],
    connect: async () => void 0,
    secretBox: testSecretBox(),
    audit: async (entry) => {
      audits.push(entry);
    },
    logger,
    realtime,
    authorize: async () => ({ id: "test-owner" }),
    loadConfigs: async () => toMap(),
    env: options.env ?? {},
    systemActorId: "test-owner",
    ...options.overrides
  };
  setRuntime(deps);
  invalidateStoredIntegrations();
  invalidateDynamicIntegrations();
  return {
    deps,
    registry,
    audits,
    logger,
    realtime,
    setConfigs(next) {
      configs = next;
      invalidateStoredIntegrations();
    }
  };
}

export { createTestRuntime, memoryLogger, memoryRealtime, testSecretBox };
