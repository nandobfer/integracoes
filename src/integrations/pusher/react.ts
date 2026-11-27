import type { Options } from "pusher-js"
import { parsePusherClientUrls, pickPusherClientEndpoint } from "../../core/pusher-url"
import type { PusherClientConfig } from "./index"

export type { PusherClientConfig } from "./index"

/**
 * Opções do `pusher-js`. Modo `host`: WebSocket direto no host/porta (e caminho, via `wsPath`) do
 * endereço que combina com a página aberta (sem fallback HTTP nem estatísticas do Pusher). `null`
 * quando falta key, cluster ou URL válida. `authEndpoint`: a rota de autorização dos canais do app.
 */
export function buildPusherClientOptions(
    config: PusherClientConfig,
    authEndpoint: string,
    page: { hostname: string; protocol: string } | undefined = typeof window === "undefined" ? undefined : window.location,
): Options | null {
    if (!config.key) return null
    if (config.mode === "host") {
        const endpoint = pickPusherClientEndpoint(parsePusherClientUrls(config.url) ?? [], page)
        if (!endpoint) return null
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
        }
    }
    if (!config.cluster) return null
    return { cluster: config.cluster, authEndpoint }
}
