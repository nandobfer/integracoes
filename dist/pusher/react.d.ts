import { Options } from 'pusher-js';

/** Configuração pública do navegador (key, modo e cluster ou URL). */
interface PusherClientConfig {
    key?: string;
    /** `host`: servidor próprio (ex.: Soketi) pela `url`; ausente ou `cluster`: Pusher na nuvem. */
    mode?: string;
    cluster?: string;
    url?: string;
}

/**
 * Opções do `pusher-js`. Modo `host`: WebSocket direto no host/porta (e caminho, via `wsPath`) do
 * endereço que combina com a página aberta (sem fallback HTTP nem estatísticas do Pusher). `null`
 * quando falta key, cluster ou URL válida. `authEndpoint`: a rota de autorização dos canais do app.
 */
declare function buildPusherClientOptions(config: PusherClientConfig, authEndpoint: string, page?: {
    hostname: string;
    protocol: string;
} | undefined): Options | null;

export { type PusherClientConfig, buildPusherClientOptions };
