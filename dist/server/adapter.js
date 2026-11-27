export function defineIntegrationServer(adapter) {
    return adapter;
}
/** Acrescenta rotas, rotinas e ganchos a um adaptador existente (ex.: abas do GitHub no Opex), sem copiá-lo. */
export function extendIntegrationServer(adapter, extension) {
    return {
        ...adapter,
        ...extension,
        jobs: { ...(adapter.jobs ?? {}), ...(extension.jobs ?? {}) },
        routes: [...(adapter.routes ?? []), ...(extension.routes ?? [])],
        onEnable: adapter.onEnable && extension.onEnable
            ? async (actorId) => {
                await adapter.onEnable(actorId);
                await extension.onEnable(actorId);
            }
            : (extension.onEnable ?? adapter.onEnable),
    };
}
