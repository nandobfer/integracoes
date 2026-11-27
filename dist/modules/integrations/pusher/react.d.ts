import { Options } from 'pusher-js';
import { PusherClientConfig } from './index.js';
import '../../core/definition.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/fields.js';
import '../../core/pusher-url.js';

/**
 * Opções do `pusher-js`. Modo `host`: WebSocket direto no host/porta (e caminho, via `wsPath`) do
 * endereço que combina com a página aberta (sem fallback HTTP nem estatísticas do Pusher). `null`
 * quando falta key, cluster ou URL válida. `authEndpoint`: a rota de autorização dos canais do app.
 */
declare function buildPusherClientOptions(config: PusherClientConfig, authEndpoint: string, page?: {
    hostname: string;
    protocol: string;
} | undefined): Options | null;

export { PusherClientConfig, buildPusherClientOptions };
