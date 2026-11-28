import { setRuntime } from "./runtime.js";
import { getIntegration, getIntegrationConfig } from "./config.js";
import { handleIntegrationsRequest, nextIntegrationsHandlers } from "./router.js";
export * from "./runtime.js";
export * from "./services.js";
export * from "./adapter.js";
export * from "./tester.js";
export * from "./secret-box.js";
export * from "./store-types.js";
export * from "./persistence.js";
export { loadStoredIntegrations, loadStoredIntegration, invalidateStoredIntegrations, INTEGRATION_CACHE_TTL_MS } from "./store.js";
export * from "./config.js";
export * from "./debug.js";
export { activeRegistry, getDefinition, requireDefinition, serverAdapterFor, invalidateDynamicIntegrations } from "./registry-runtime.js";
export * from "./service.js";
export * from "./test-runner.js";
export { registerInternalJob, registerBuiltInJobs, runSchedulerTick, runFastSchedulerTick, runJobNow, rescheduleJobs, syncJobState, tickReference, startCronScheduler, CronJobRunError, SCHEDULER_TICK_MS, FAST_SCHEDULER_TICK_MS, JOB_LEASE_MS, FAST_JOB_LEASE_MS, } from "./scheduler.js";
export { handleIntegrationsRequest, nextIntegrationsHandlers, json, ok as jsonOk, fail as jsonFail, DEFAULT_MOUNT } from "./router.js";
export { ExplorerError, executeExplorerOperation, getExplorerSpec } from "./openapi/explorer-service.js";
export { resolveExplorerTarget } from "./openapi/adapters.js";
export { OpenApiSpecError, parseOpenApiSpec } from "./openapi/parser.js";
export { findSpecUrlCandidates, loadOpenApiSpec } from "./openapi/spec-source.js";
/**
 * Instância da central no servidor. Chame UMA vez por processo (ex.: `src/lib/integrations/runtime.ts`)
 * com as dependências do app. Devolve as funções já tipadas pelo mapa de valores do app.
 */
export function createIntegrationsServer(deps) {
    setRuntime(deps);
    return {
        deps,
        registry: deps.registry,
        getIntegration: (id) => getIntegration(id),
        getIntegrationConfig: (id) => getIntegrationConfig(id),
        handle: handleIntegrationsRequest,
        nextHandlers: nextIntegrationsHandlers,
    };
}
