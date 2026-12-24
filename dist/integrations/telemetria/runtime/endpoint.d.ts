import { type IncomingMessage, type Server, type ServerResponse } from "node:http";
/** Endpoint privado de coleta: uma porta própria, fora das rotas do app, restrita ao endereço do Prometheus. */
export interface MetricsEndpointOptions {
    render: () => string;
    /** Endereços do socket aceitos. Cabeçalhos como `X-Forwarded-For` são ignorados. */
    allowedAddresses: readonly string[];
}
export declare function metricsRequestHandler({ render, allowedAddresses }: MetricsEndpointOptions): (request: IncomingMessage, response: ServerResponse) => void;
export declare function startMetricsEndpoint({ port, host, onError, ...options }: MetricsEndpointOptions & {
    port?: number;
    host?: string;
    onError?: (error: Error) => void;
}): Server;
