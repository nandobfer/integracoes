import { setRuntime, type IntegrationsServerDeps } from "./runtime"
import { getIntegration, getIntegrationConfig, type ResolvedIntegration } from "./config"
import { handleIntegrationsRequest, nextIntegrationsHandlers } from "./router"

export * from "./runtime"
export * from "./services"
export * from "./adapter"
export * from "./tester"
export * from "./secret-box"
export * from "./store-types"
export * from "./persistence"
export { loadStoredIntegrations, loadStoredIntegration, invalidateStoredIntegrations, INTEGRATION_CACHE_TTL_MS } from "./store"
export * from "./config"
export * from "./debug"
export { activeRegistry, getDefinition, requireDefinition, serverAdapterFor, invalidateDynamicIntegrations } from "./registry-runtime"
export * from "./service"
export * from "./test-runner"
export {
    registerInternalJob,
    registerBuiltInJobs,
    runSchedulerTick,
    runFastSchedulerTick,
    runJobNow,
    rescheduleJobs,
    syncJobState,
    tickReference,
    startCronScheduler,
    CronJobRunError,
    SCHEDULER_TICK_MS,
    FAST_SCHEDULER_TICK_MS,
    JOB_LEASE_MS,
    FAST_JOB_LEASE_MS,
    type ManualRunResult,
    type TickResult,
} from "./scheduler"
export { handleIntegrationsRequest, nextIntegrationsHandlers, json, ok as jsonOk, fail as jsonFail, DEFAULT_MOUNT, type HandleOptions } from "./router"
export { ExplorerError, executeExplorerOperation, getExplorerSpec } from "./openapi/explorer-service"
export { resolveExplorerTarget, type ResolvedExplorerTarget } from "./openapi/adapters"
export { OpenApiSpecError, parseOpenApiSpec } from "./openapi/parser"
export { findSpecUrlCandidates, loadOpenApiSpec } from "./openapi/spec-source"

/**
 * Instância da central no servidor. Chame UMA vez por processo (ex.: `src/lib/integrations/runtime.ts`)
 * com as dependências do app. Devolve as funções já tipadas pelo mapa de valores do app.
 */
export function createIntegrationsServer<ConfigMap extends Record<string, Record<string, unknown>> = Record<string, Record<string, unknown>>>(deps: IntegrationsServerDeps) {
    setRuntime(deps)
    return {
        deps,
        registry: deps.registry,
        getIntegration: <Id extends keyof ConfigMap & string>(id: Id) => getIntegration<ConfigMap[Id]>(id) as Promise<ResolvedIntegration<ConfigMap[Id]>>,
        getIntegrationConfig: <Id extends keyof ConfigMap & string>(id: Id) => getIntegrationConfig<ConfigMap[Id]>(id),
        handle: handleIntegrationsRequest,
        nextHandlers: nextIntegrationsHandlers,
    }
}
