import { o as IntegrationDefinition } from '../definition-CqogNkQ0.js';
import { a as IntegrationRegistry } from '../registry-Bv9WFcqU.js';
import { b as IntegrationsServerDeps, A as AuditEntry, c as IntegrationsLogger, S as StoredIntegration, a as IntegrationServerAdapter } from '../adapter-wSD2wstm.js';
import { S as SecretBox } from '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';

/**
 * Apoio aos testes dos apps e da biblioteca (Vitest/Jest): runtime em memória, sem banco nem rede.
 * Substitui o mock da store de integrações: as configurações vêm de `configs` (ou só do ambiente).
 */
/** Cofre com chave fixa (só para testes). */
declare function testSecretBox(key?: string): SecretBox;
/** Logger que guarda as linhas (para conferir mensagens sem Pino). */
declare function memoryLogger(): IntegrationsLogger & {
    lines: {
        level: string;
        obj: unknown;
        msg?: string;
    }[];
};
/** Realtime falso: grava cada publicação. */
declare function memoryRealtime(): {
    events: {
        channels: string[];
        event: string;
        payload: unknown;
    }[];
    trigger(channels: string | string[], event: string, payload: unknown): Promise<void>;
    publishAppEvent(event: string, payload: Record<string, unknown>): Promise<void>;
};
interface TestRuntimeOptions {
    integrations: readonly IntegrationDefinition[];
    adapters?: readonly IntegrationServerAdapter[];
    /** Configurações salvas por id (o que estaria em `integration_configs`). */
    configs?: Record<string, Partial<StoredIntegration>>;
    env?: Record<string, string | undefined>;
    basePath?: string;
    overrides?: Partial<IntegrationsServerDeps>;
}
interface TestRuntime {
    deps: IntegrationsServerDeps;
    registry: IntegrationRegistry;
    audits: AuditEntry[];
    logger: ReturnType<typeof memoryLogger>;
    realtime: ReturnType<typeof memoryRealtime>;
    /** Troca as configurações salvas (e limpa o cache). */
    setConfigs(configs: Record<string, Partial<StoredIntegration>>): void;
}
/** Liga o runtime da biblioteca em memória: o dono é o ator de toda requisição. */
declare function createTestRuntime(options: TestRuntimeOptions): TestRuntime;

export { type TestRuntime, type TestRuntimeOptions, createTestRuntime, memoryLogger, memoryRealtime, testSecretBox };
