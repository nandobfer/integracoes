import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http"

/** Endpoint privado de coleta: uma porta própria, fora das rotas do app, restrita ao endereço do Prometheus. */

export interface MetricsEndpointOptions {
    render: () => string
    /** Endereços do socket aceitos. Cabeçalhos como `X-Forwarded-For` são ignorados. */
    allowedAddresses: readonly string[]
}

export function metricsRequestHandler({ render, allowedAddresses }: MetricsEndpointOptions) {
    return (request: IncomingMessage, response: ServerResponse): void => {
        const address = request.socket.remoteAddress?.replace(/^::ffff:/i, "")
        if (!address || !allowedAddresses.includes(address)) return void response.writeHead(403).end()
        if (request.url !== "/metrics") return void response.writeHead(404).end()
        if (request.method !== "GET") return void response.writeHead(405, { Allow: "GET" }).end()
        response.writeHead(200, { "Content-Type": "text/plain; version=0.0.4; charset=utf-8" }).end(render())
    }
}

export function startMetricsEndpoint({ port = 9464, host = "0.0.0.0", onError, ...options }: MetricsEndpointOptions & { port?: number; host?: string; onError?: (error: Error) => void }): Server {
    const server = createServer(metricsRequestHandler(options))
    server.on("error", (error) => onError?.(error))
    server.listen(port, host).unref()
    return server
}
