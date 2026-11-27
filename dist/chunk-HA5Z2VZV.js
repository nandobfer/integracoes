// src/integrations/ia/server-config.ts
var hooks = {};
function configureIaServer(next) {
  hooks = next;
}
function iaServerHooks() {
  return hooks;
}

export { configureIaServer, iaServerHooks };
