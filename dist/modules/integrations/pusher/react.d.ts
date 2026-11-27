import type { Options } from "pusher-js";
import type { PusherClientConfig } from "./index";
export type { PusherClientConfig } from "./index";
/**
 * Opções do `pusher-js`. Modo `host`: WebSocket direto no host/porta (e caminho, via `wsPath`) do
 * endereço que combina com a página aberta (sem fallback HTTP nem estatísticas do Pusher). `null`
 * quando falta key, cluster ou URL válida. `authEndpoint`: a rota de autorização dos canais do app.
 */
export declare function buildPusherClientOptions(config: PusherClientConfig, authEndpoint: string, page?: {
    hostname: string;
    protocol: string;
} | undefined): Options | null;
