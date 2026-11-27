// src/server/runtime.ts
var RUNTIME_KEY = /* @__PURE__ */ Symbol.for("@nandobfer/integracoes/server-runtime");
var store = globalThis;
function setRuntime(deps) {
  store[RUNTIME_KEY] = deps;
}
function runtime() {
  const current = store[RUNTIME_KEY];
  if (!current) throw new Error("@nandobfer/integracoes: chame createIntegrationsServer() antes de usar a central de integra\xE7\xF5es");
  return current;
}
function hasRuntime() {
  return Boolean(store[RUNTIME_KEY]);
}
function readEnv(names) {
  const env = store[RUNTIME_KEY]?.env ?? process.env;
  for (const name of names ?? []) {
    const value = env[name]?.trim();
    if (value) return value;
  }
  return void 0;
}

export { hasRuntime, readEnv, runtime, setRuntime };
