/**
 * URL de um servidor compatível com o protocolo do Pusher (ex.: Soketi) — módulo PURO,
 * usado pelo servidor, pelo navegador e pela validação do formulário.
 *
 * `http`/`ws` = sem TLS; `https`/`wss` = com TLS. Sem porta explícita, usa 80/443. Só a
 * origem é aceita: caminho, query ou fragmento tornam a URL inválida.
 */
interface PusherEndpoint {
    host: string;
    port: number;
    useTLS: boolean;
}
/** `null` quando a URL está vazia ou não é uma origem http(s)/ws(s) válida. */
declare function parsePusherUrl(raw: string | undefined | null): PusherEndpoint | null;
declare function isValidPusherUrl(raw: string | undefined | null): boolean;
/** Endereço do navegador: além da origem, aceita caminho (proxy com prefixo → `wsPath`). */
interface PusherClientEndpoint extends PusherEndpoint {
    /** `""` ou `/segmento[/...]`, sem barra final. */
    path: string;
}
/**
 * "URL pública do cliente": um ou mais endereços separados por vírgula ou espaço, cada um com
 * caminho opcional (ex.: `ws://192.168.0.64:6001, wss://reserva.exemplo.com.br/dev/soketi`).
 * `null` quando vazio ou quando algum endereço é inválido.
 */
declare function parsePusherClientUrls(raw: string | undefined | null): PusherClientEndpoint[] | null;
declare function isValidPusherClientUrls(raw: string | undefined | null): boolean;
/**
 * Endereço para a página aberta: o de mesmo host; senão o de mesmo TLS (página `https` só
 * conecta em `wss`); senão o primeiro.
 */
declare function pickPusherClientEndpoint(endpoints: PusherClientEndpoint[], page?: {
    hostname: string;
    protocol: string;
}): PusherClientEndpoint | null;

export { type PusherClientEndpoint as P, type PusherEndpoint as a, isValidPusherUrl as b, parsePusherUrl as c, pickPusherClientEndpoint as d, isValidPusherClientUrls as i, parsePusherClientUrls as p };
