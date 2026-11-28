import type { IntegrationDefinition } from "../core/definition";
import { type IntegrationRegistry } from "../core/registry";
import type { IntegrationServerAdapter } from "../server/adapter";
import { type AuditEntry, type IntegrationsLogger, type IntegrationsServerDeps } from "../server/runtime";
import { type SecretBox } from "../server/secret-box";
import type { StoredIntegration } from "../server/store-types";
import { type MemoryPersistence } from "./memory-persistence";
export { memoryPersistence, type MemoryPersistence, type MemoryPersistenceState } from "./memory-persistence";
/**
 * Apoio aos testes dos apps e da biblioteca (Vitest/Jest): runtime em memória, sem banco nem rede.
 * Substitui o mock da store de integrações: as configurações vêm de `configs` (ou só do ambiente).
 */
/** Cofre com chave fixa (só para testes). */
export declare function testSecretBox(key?: string): SecretBox;
/** Logger que guarda as linhas (para conferir mensagens sem Pino). */
export declare function memoryLogger(): IntegrationsLogger & {
    lines: {
        level: string;
        obj: unknown;
        msg?: string;
    }[];
};
/** Realtime falso: grava cada publicação. */
export declare function memoryRealtime(): {
    events: {
        channels: string[];
        event: string;
        payload: unknown;
    }[];
    trigger(channels: string | string[], event: string, payload: unknown): Promise<void>;
    publishAppEvent(event: string, payload: Record<string, unknown>): Promise<void>;
};
export interface TestRuntimeOptions {
    integrations: readonly IntegrationDefinition[];
    adapters?: readonly IntegrationServerAdapter[];
    /** Configurações salvas por id (o que estaria em `integration_configs`). */
    configs?: Record<string, Partial<StoredIntegration>>;
    env?: Record<string, string | undefined>;
    basePath?: string;
    overrides?: Partial<IntegrationsServerDeps>;
}
export interface TestRuntime {
    deps: IntegrationsServerDeps;
    registry: IntegrationRegistry;
    audits: AuditEntry[];
    logger: ReturnType<typeof memoryLogger>;
    realtime: ReturnType<typeof memoryRealtime>;
    /** Persistência em memória do runtime (configurações, status, logs, rotinas). */
    persistence: MemoryPersistence;
    /** Troca as configurações salvas (e limpa o cache). */
    setConfigs(configs: Record<string, Partial<StoredIntegration>>): void;
}
/** Liga o runtime da biblioteca em memória: o dono é o ator de toda requisição. */
export declare function createTestRuntime(options: TestRuntimeOptions): TestRuntime;
