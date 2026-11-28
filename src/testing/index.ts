import { randomBytes } from "node:crypto"
import type { IntegrationDefinition } from "../core/definition"
import { createIntegrationRegistry, type IntegrationRegistry } from "../core/registry"
import type { IntegrationServerAdapter } from "../server/adapter"
import { invalidateDynamicIntegrations } from "../server/registry-runtime"
import { setRuntime, type AuditEntry, type IntegrationsLogger, type IntegrationsServerDeps } from "../server/runtime"
import { createSecretBox, type SecretBox } from "../server/secret-box"
import { invalidateStoredIntegrations } from "../server/store"
import type { StoredIntegration } from "../server/store-types"
import { memoryPersistence, type MemoryPersistence } from "./memory-persistence"

export { memoryPersistence, type MemoryPersistence, type MemoryPersistenceState } from "./memory-persistence"

/**
 * Apoio aos testes dos apps e da biblioteca (Vitest/Jest): runtime em memória, sem banco nem rede.
 * Substitui o mock da store de integrações: as configurações vêm de `configs` (ou só do ambiente).
 */

/** Cofre com chave fixa (só para testes). */
export function testSecretBox(key: string = randomBytes(32).toString("base64")): SecretBox {
    return createSecretBox({ key: () => key })
}

/** Logger que guarda as linhas (para conferir mensagens sem Pino). */
export function memoryLogger(): IntegrationsLogger & { lines: { level: string; obj: unknown; msg?: string }[] } {
    const lines: { level: string; obj: unknown; msg?: string }[] = []
    const push = (level: string) => (obj: unknown, msg?: string) => {
        lines.push({ level, obj, msg })
    }
    return { lines, info: push("info"), warn: push("warn"), error: push("error"), debug: push("debug") }
}

/** Realtime falso: grava cada publicação. */
export function memoryRealtime() {
    const events: { channels: string[]; event: string; payload: unknown }[] = []
    return {
        events,
        async trigger(channels: string | string[], event: string, payload: unknown) {
            events.push({ channels: Array.isArray(channels) ? channels : [channels], event, payload })
        },
        async publishAppEvent(event: string, payload: Record<string, unknown>) {
            events.push({ channels: ["private-app"], event, payload })
        },
    }
}

export interface TestRuntimeOptions {
    integrations: readonly IntegrationDefinition[]
    adapters?: readonly IntegrationServerAdapter[]
    /** Configurações salvas por id (o que estaria em `integration_configs`). */
    configs?: Record<string, Partial<StoredIntegration>>
    env?: Record<string, string | undefined>
    basePath?: string
    overrides?: Partial<IntegrationsServerDeps>
}

export interface TestRuntime {
    deps: IntegrationsServerDeps
    registry: IntegrationRegistry
    audits: AuditEntry[]
    logger: ReturnType<typeof memoryLogger>
    realtime: ReturnType<typeof memoryRealtime>
    /** Persistência em memória do runtime (configurações, status, logs, rotinas). */
    persistence: MemoryPersistence
    /** Troca as configurações salvas (e limpa o cache). */
    setConfigs(configs: Record<string, Partial<StoredIntegration>>): void
}

/** Liga o runtime da biblioteca em memória: o dono é o ator de toda requisição. */
export function createTestRuntime(options: TestRuntimeOptions): TestRuntime {
    const registry = createIntegrationRegistry({ integrations: options.integrations, basePath: options.basePath })
    const audits: AuditEntry[] = []
    const logger = memoryLogger()
    const realtime = memoryRealtime()
    const persistence = memoryPersistence({ configs: options.configs })
    const deps: IntegrationsServerDeps = {
        registry,
        adapters: options.adapters ?? [],
        connect: async () => undefined,
        secretBox: testSecretBox(),
        audit: async (entry) => {
            audits.push(entry)
        },
        logger,
        realtime,
        authorize: async () => ({ id: "test-owner" }),
        persistence,
        env: options.env ?? {},
        systemActorId: "test-owner",
        ...options.overrides,
    }
    setRuntime(deps)
    invalidateStoredIntegrations()
    invalidateDynamicIntegrations()
    return {
        deps,
        registry,
        audits,
        logger,
        realtime,
        persistence,
        setConfigs(next) {
            persistence.state.configs = memoryPersistence({ configs: next }).state.configs
            invalidateStoredIntegrations()
        },
    }
}
