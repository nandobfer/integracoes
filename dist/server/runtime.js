/**
 * Guardado em `globalThis`: o bundler do app pode duplicar o módulo entre entradas (rotas,
 * `instrumentation`), e todas precisam ver o mesmo runtime configurado uma vez por processo.
 */
const RUNTIME_KEY = Symbol.for("@nandobfer/integracoes/server-runtime");
/** Marca de que o servidor da central foi carregado no processo (o setup de testes do app usa para ligar o runtime só quando preciso). */
const LOADED_KEY = Symbol.for("@nandobfer/integracoes/server-loaded");
const store = globalThis;
store[LOADED_KEY] = true;
export function setRuntime(deps) {
    store[RUNTIME_KEY] = deps;
}
export function runtime() {
    const current = store[RUNTIME_KEY];
    if (!current)
        throw new Error("@nandobfer/integracoes: chame createIntegrationsServer() antes de usar a central de integrações");
    return current;
}
export function hasRuntime() {
    return Boolean(store[RUNTIME_KEY]);
}
export function readEnv(names) {
    const env = store[RUNTIME_KEY]?.env ?? process.env;
    for (const name of names ?? []) {
        const value = env[name]?.trim();
        if (value)
            return value;
    }
    return undefined;
}
