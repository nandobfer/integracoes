/**
 * Runtime dos testes portados do Opex: liga a central às pontes `@/lib/*` (ver `vitest.config.ts`)
 * a cada teste, por import dinâmico — assim o `vi.mock` que o teste faz dessas pontes vale também
 * dentro da biblioteca (auditoria, eventos, banco, logger, cliente HTTP e realtime da tela).
 */
import { beforeEach } from "vitest"
import { createIntegrationRegistry } from "../../src/core/registry"
import { setRuntime, type IntegrationsLogger } from "../../src/server/runtime"
import { createSecretBox } from "../../src/server/secret-box"
import { invalidateStoredIntegrations } from "../../src/server/store"
import { extendPersistence } from "../../src/server/persistence"
import { invalidateDynamicIntegrations } from "../../src/server/registry-runtime"
import { setClientRuntime, type IntegrationsRealtimeClient } from "../../src/react/runtime"
import { configureIa } from "../../src/integrations/ia/config"
import { OPEX_CONSUMPTION_ORIGIN_LABELS } from "./opex-origin-labels"
import { pusherIntegration } from "../../src/integrations/pusher/index"
import { smtpIntegration } from "../../src/integrations/smtp/index"
import { storageS3Integration } from "../../src/integrations/storage-s3/index"
import { githubIntegration } from "../../src/integrations/github/index"
import { cronsIntegration } from "../../src/integrations/crons/index"
import { internalApiIntegration } from "../../src/integrations/internal-api/index"
import { aiCostIntegrations, aiIntegrationList } from "../../src/integrations/ia/index"

const KEY = Buffer.alloc(32, 9).toString("base64")

export const opexTestRegistry = createIntegrationRegistry({
    integrations: [pusherIntegration(), internalApiIntegration({ specPath: "/api/openapi.json" }), cronsIntegration(), githubIntegration(), ...aiIntegrationList(), smtpIntegration(), storageS3Integration(), ...aiCostIntegrations()],
})

let clientApi: unknown

const noop = () => undefined
const silentLogger: IntegrationsLogger = { info: noop, warn: noop, error: noop, debug: noop }

/** Lê um export do módulo (o `vi.mock` parcial do teste lança ao ler o que não declarou). */
function attempt<T>(read: () => T): T | undefined {
    try {
        return read() ?? undefined
    } catch {
        return undefined
    }
}

let clientRealtime: IntegrationsRealtimeClient | undefined

/** Realtime da tela no teste atual (o de `@/lib/pusher/client`, simulado ou não pelo teste). */
export const testClientRealtime = () => clientRealtime

/** Cliente HTTP da tela no teste atual (o de `@/lib/api`, simulado ou não pelo teste). */
export const testClientApi = () => clientApi as Parameters<typeof setClientRuntime>[0]["api"]

// Configuração do Opex na camada de IA (nome do app, rótulos das origens do consumo e o aviso do Engramind no chaveiro).
configureIa({
    appName: "Opex",
    originLabels: OPEX_CONSUMPTION_ORIGIN_LABELS,
    keyRingNotes: Object.fromEntries(["gemini", "anthropic", "openai", "deepseek"].map((provider) => [provider, "O Engramind aceita uma só chave: ele recebe a chave principal."])),
})

beforeEach(async () => {
    const [db, audit, channels, loggerModule, api, pusherClient] = await Promise.all([
        import("@/lib/db"),
        import("@/lib/audit/record"),
        import("@/lib/pusher/channels"),
        import("@/lib/logger"),
        import("@/lib/api"),
        import("@/lib/pusher/client"),
    ])
    const appLogger = (attempt(() => loggerModule.logger) ?? attempt(() => (loggerModule.loggerFor as () => unknown)()) ?? silentLogger) as IntegrationsLogger
    setRuntime({
        registry: opexTestRegistry,
        adapters: [],
        connect: async () => {
            await attempt(() => db.dbConnect)?.()
        },
        secretBox: createSecretBox({ key: () => KEY }),
        audit: async (entry) => {
            // No Opex, `recordAudit` também sai de `@/lib/db`: vale o que o teste simulou.
            const record = attempt(() => (db as { recordAudit?: (entry: unknown) => Promise<void> }).recordAudit) ?? attempt(() => audit.recordAudit)
            await record?.(entry)
        },
        logger: appLogger,
        realtime: {
            trigger: async () => undefined,
            publishAppEvent: async (event: string, payload: Record<string, unknown>) => {
                await attempt(() => channels.publishAppEvent)?.(event, payload)
            },
        },
        authorize: async () => ({ id: "local" }),
        persistence: extendPersistence({ configs: { list: async () => [] } }),
        env: process.env,
        systemActorId: "local",
    })
    clientApi = attempt(() => api.api)
    clientRealtime = {
        isAvailable: () => attempt(() => pusherClient.isPusherClientAvailable()) ?? false,
        acquire: (name: string) => pusherClient.acquireChannel(name) as never,
        release: (name: string) => {
            attempt(() => pusherClient.releaseChannel(name))
        },
    }
    setClientRuntime({
        api: api.api,
        apiBasePath: "/api",
        realtime: clientRealtime,
    })
    invalidateStoredIntegrations()
    invalidateDynamicIntegrations()
})
