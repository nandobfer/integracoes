import { randomBytes } from "node:crypto";
import { createIntegrationRegistry } from "../core/registry.js";
import { invalidateDynamicIntegrations } from "../server/registry-runtime.js";
import { setRuntime } from "../server/runtime.js";
import { createSecretBox } from "../server/secret-box.js";
import { invalidateStoredIntegrations } from "../server/store.js";
import { memoryPersistence } from "./memory-persistence.js";
export { memoryPersistence } from "./memory-persistence.js";
/**
 * Apoio aos testes dos apps e da biblioteca (Vitest/Jest): runtime em memória, sem banco nem rede.
 * Substitui o mock da store de integrações: as configurações vêm de `configs` (ou só do ambiente).
 */
/** Cofre com chave fixa (só para testes). */
export function testSecretBox(key = randomBytes(32).toString("base64")) {
    return createSecretBox({ key: () => key });
}
/** Logger que guarda as linhas (para conferir mensagens sem Pino). */
export function memoryLogger() {
    const lines = [];
    const push = (level) => (obj, msg) => {
        lines.push({ level, obj, msg });
    };
    return { lines, info: push("info"), warn: push("warn"), error: push("error"), debug: push("debug") };
}
/** Realtime falso: grava cada publicação. */
export function memoryRealtime() {
    const events = [];
    return {
        events,
        async trigger(channels, event, payload) {
            events.push({ channels: Array.isArray(channels) ? channels : [channels], event, payload });
        },
        async publishAppEvent(event, payload) {
            events.push({ channels: ["private-app"], event, payload });
        },
    };
}
/** Liga o runtime da biblioteca em memória: o dono é o ator de toda requisição. */
export function createTestRuntime(options) {
    const registry = createIntegrationRegistry({ integrations: options.integrations, basePath: options.basePath });
    const audits = [];
    const logger = memoryLogger();
    const realtime = memoryRealtime();
    const persistence = memoryPersistence({ configs: options.configs });
    const deps = {
        registry,
        adapters: options.adapters ?? [],
        connect: async () => undefined,
        secretBox: testSecretBox(),
        audit: async (entry) => {
            audits.push(entry);
        },
        logger,
        realtime,
        authorize: async () => ({ id: "test-owner" }),
        persistence,
        env: options.env ?? {},
        systemActorId: "test-owner",
        ...options.overrides,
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
        persistence,
        setConfigs(next) {
            persistence.state.configs = memoryPersistence({ configs: next }).state.configs;
            invalidateStoredIntegrations();
        },
    };
}
