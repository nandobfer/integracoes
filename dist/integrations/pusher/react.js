import { parsePusherClientUrls, pickPusherClientEndpoint } from "../../core/pusher-url.js";
/**
 * Opções do `pusher-js`. Modo `host`: WebSocket direto no host/porta (e caminho, via `wsPath`) do
 * endereço que combina com a página aberta (sem fallback HTTP nem estatísticas do Pusher). `null`
 * quando falta key, cluster ou URL válida. `authEndpoint`: a rota de autorização dos canais do app.
 */
export function buildPusherClientOptions(config, authEndpoint, page = typeof window === "undefined" ? undefined : window.location) {
    if (!config.key)
        return null;
    if (config.mode === "host") {
        const endpoint = pickPusherClientEndpoint(parsePusherClientUrls(config.url) ?? [], page);
        if (!endpoint)
            return null;
        return {
            cluster: "",
            wsHost: endpoint.host,
            wsPort: endpoint.port,
            wssPort: endpoint.port,
            ...(endpoint.path ? { wsPath: endpoint.path } : {}),
            forceTLS: endpoint.useTLS,
            enabledTransports: ["ws", "wss"],
            disableStats: true,
            authEndpoint,
        };
    }
    if (!config.cluster)
        return null;
    return { cluster: config.cluster, authEndpoint };
}
