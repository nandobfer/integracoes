import { IntegrationRegistry } from '../core/registry.js';
import { b as IntegrationsServerDeps } from '../../adapter-C1RKi1R9.js';
export { A as AuditAction, c as AuditEntry, E as ExplorerAuthorizer, H as HttpMethod, d as IntegrationAction, a as IntegrationRoute, e as IntegrationRouteContext, I as IntegrationServerAdapter, f as IntegrationsActor, g as IntegrationsLogger, h as IntegrationsRealtime, i as InternalJobRunner, j as defineIntegrationServer, k as extendIntegrationServer, l as hasRuntime, r as readEnv, m as runtime, s as setRuntime } from '../../adapter-C1RKi1R9.js';
import { ResolvedIntegration } from './config.js';
export { CRONS_INTEGRATION_ID, activeApiKeyOf, buildResolvedIntegration, coercePublicValue, defaultInternalBaseUrl, getIntegration, getIntegrationConfig, getInternalBaseUrl, isIntegrationConfigured, managedSwaggerUrl, resolvePublicField, selectedApiKeysOf } from './config.js';
import { handleIntegrationsRequest, nextIntegrationsHandlers } from './router.js';
export { DEFAULT_MOUNT, HandleOptions, json, fail as jsonFail, ok as jsonOk } from './router.js';
export { AcaoAuditoria, RecordAuditInput, ScopedLogger, dbConnect, failResponse, isDomainError, logger, loggerFor, okResponse, parseBody, publishAppEvent, recordAudit, route, runAfterResponse, systemActorId, validationErrorResponse } from './services.js';
export { IntegrationTestError, IntegrationTester, TestEmit, TesterContext, TesterResult, TesterWarning, describeFetchError, fail, stepSignal, warnResult } from './tester.js';
export { DEFAULT_SECRET_BOX_ENV, EncryptedSecret, SECRET_BOX_VERSION, SecretBox, SecretBoxDecryptError, SecretBoxKeyError, createSecretBox, isEncryptedSecret, resolveSecretBoxKey } from './secret-box.js';
export { StoredApiKey, StoredIntegration } from './store-types.js';
export { INTEGRATION_CACHE_TTL_MS, invalidateStoredIntegrations, loadStoredIntegration, loadStoredIntegrations } from './store.js';
export { IntegrationDebugger, chunkForPusher, debugFetch, drainIntegrationDebug, integrationDebug } from './debug.js';
export { activeRegistry, getDefinition, invalidateDynamicIntegrations, requireDefinition, serverAdapterFor } from './registry-runtime.js';
export { INTEGRATION_AUDIT_ENTITY, IntegrationUpdateError, RUNNING_STALE_MS, getIntegrationDetail, jobsToReschedule, listIntegrationLogs, listIntegrations, runIntegrationEnableHook, toCronStateDto, toHealth, updateIntegration } from './service.js';
export { INTEGRATION_TEST_RETRY_DELAY_MS, INTEGRATION_TEST_TIMEOUT_MS, IntegrationTestResult, runAllIntegrationHealthChecks, runIntegrationTest } from './test-runner.js';
export { CronJobRunError, FAST_JOB_LEASE_MS, FAST_SCHEDULER_TICK_MS, JOB_LEASE_MS, ManualRunResult, SCHEDULER_TICK_MS, TickResult, registerBuiltInJobs, registerInternalJob, rescheduleJobs, runFastSchedulerTick, runJobNow, runSchedulerTick, startCronScheduler, syncJobState, tickReference } from './scheduler.js';
export { ExplorerError, executeExplorerOperation, getExplorerSpec } from './openapi/explorer-service.js';
export { ResolvedExplorerTarget, resolveExplorerTarget } from './openapi/adapters.js';
export { OpenApiSpecError, parseOpenApiSpec } from './openapi/parser.js';
export { loadOpenApiSpec } from './openapi/spec-source.js';
export { DomainError } from '../core/errors.js';
import '../core/crons.js';
import '../core/schedule.js';
import '../core/definition.js';
import '../core/fields.js';
import '../core/dto.js';
import '../core/log-format.js';
import 'zod';
import '../core/schemas.js';
import '../mongoose/core-models.js';
import 'mongoose';
import '../core/openapi/types.js';

/**
 * Instância da central no servidor. Chame UMA vez por processo (ex.: `src/lib/integrations/runtime.ts`)
 * com as dependências do app. Devolve as funções já tipadas pelo mapa de valores do app.
 */
declare function createIntegrationsServer<ConfigMap extends Record<string, Record<string, unknown>> = Record<string, Record<string, unknown>>>(deps: IntegrationsServerDeps): {
    deps: IntegrationsServerDeps;
    registry: IntegrationRegistry;
    getIntegration: <Id extends keyof ConfigMap & string>(id: Id) => Promise<ResolvedIntegration<ConfigMap[Id]>>;
    getIntegrationConfig: <Id extends keyof ConfigMap & string>(id: Id) => Promise<ConfigMap[Id]>;
    handle: typeof handleIntegrationsRequest;
    nextHandlers: typeof nextIntegrationsHandlers;
};

export { IntegrationsServerDeps, ResolvedIntegration, createIntegrationsServer, handleIntegrationsRequest, nextIntegrationsHandlers };
