// src/server/runtime.ts
var current = null;
function setRuntime(deps) {
  current = deps;
}
function runtime() {
  if (!current) throw new Error("@nandobfer/integracoes: chame createIntegrationsServer() antes de usar a central de integra\xE7\xF5es");
  return current;
}
function hasRuntime() {
  return current !== null;
}
function readEnv(names) {
  const env = current?.env ?? process.env;
  for (const name of names ?? []) {
    const value = env[name]?.trim();
    if (value) return value;
  }
  return void 0;
}

export { hasRuntime, readEnv, runtime, setRuntime };
