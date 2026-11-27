// src/server/adapter.ts
function defineIntegrationServer(adapter) {
  return adapter;
}
function extendIntegrationServer(adapter, extension) {
  return {
    ...adapter,
    ...extension,
    jobs: { ...adapter.jobs ?? {}, ...extension.jobs ?? {} },
    routes: [...adapter.routes ?? [], ...extension.routes ?? []],
    onEnable: adapter.onEnable && extension.onEnable ? async (actorId) => {
      await adapter.onEnable(actorId);
      await extension.onEnable(actorId);
    } : extension.onEnable ?? adapter.onEnable
  };
}

export { defineIntegrationServer, extendIntegrationServer };
