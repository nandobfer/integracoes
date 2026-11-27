import { nextIntegrationsHandlers, handleIntegrationsRequest } from './chunk-EOY573Z7.js';
import { getIntegrationConfig, getIntegration } from './chunk-62TZ7HHC.js';
import { setRuntime } from './chunk-2TOXMUPB.js';

// src/server/index.ts
function createIntegrationsServer(deps) {
  setRuntime(deps);
  return {
    deps,
    registry: deps.registry,
    getIntegration: (id) => getIntegration(id),
    getIntegrationConfig: (id) => getIntegrationConfig(id),
    handle: handleIntegrationsRequest,
    nextHandlers: nextIntegrationsHandlers
  };
}

export { createIntegrationsServer };
