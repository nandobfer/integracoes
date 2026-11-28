import { runtime } from "./runtime.js";
let defaultLoading = null;
/** Persistência em uso: a injetada pelo app ou o adaptador Mongoose (carregado sob demanda, uma vez). */
export async function persistence() {
    const injected = runtime().persistence;
    if (injected)
        return injected;
    return defaultPersistence();
}
/**
 * Troca só algumas operações da persistência; as demais vão para `base` (padrão: o adaptador Mongoose,
 * carregado só quando uma operação delegada é usada). Ex.: testes que leem configurações vazias.
 */
export function extendPersistence(overrides, base = defaultPersistence) {
    const group = (name) => new Proxy({}, {
        get(_target, method) {
            // Não é uma promessa nem tem outras propriedades além das operações.
            if (typeof method !== "string" || method === "then")
                return undefined;
            const own = overrides[name]?.[method];
            if (own)
                return own;
            return async (...args) => {
                const delegate = (await base())[name];
                return delegate[method](...args);
            };
        },
    });
    return { configs: group("configs"), keyRing: group("keyRing"), statuses: group("statuses"), logs: group("logs"), cronStates: group("cronStates"), apiTokens: group("apiTokens") };
}
function defaultPersistence() {
    defaultLoading ??= import("../mongoose/persistence.js")
        .then((module) => module.mongoosePersistence())
        .catch((error) => {
        defaultLoading = null;
        throw error;
    });
    return defaultLoading;
}
export function toLogLine(line) {
    return { integrationId: line.integrationId, level: line.level, message: line.message, data: line.data, ts: new Date(line.ts).toISOString(), instance: line.instance };
}
