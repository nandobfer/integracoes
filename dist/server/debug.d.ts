import { type IntegrationLogLine } from "../core/log-format";
export interface IntegrationDebugger {
    info(message: string, data?: unknown): void;
    step(message: string, data?: unknown): void;
    request(message: string, data?: unknown): void;
    response(message: string, data?: unknown): void;
    success(message: string, data?: unknown): void;
    warn(message: string, data?: unknown): void;
    error(message: string, error?: unknown, data?: unknown): void;
}
/** Divide as linhas em lotes que cabem numa mensagem do realtime. */
export declare function chunkForPusher(lines: IntegrationLogLine[], maxBytes?: number): IntegrationLogLine[][];
/** Espera os eventos de debug em andamento serem gravados (scripts, antes de desconectar do banco). */
export declare function drainIntegrationDebug(): Promise<void>;
/**
 * `always`: grava mesmo com o debug desligado (logs operacionais que a tela sempre mostra, ex.: as
 * centrais de desenvolvimento do Opex).
 */
export declare function integrationDebug(id: string, options?: {
    always?: boolean;
}): IntegrationDebugger;
/**
 * `fetch` instrumentado: loga requisição (método, URL, cabeçalhos mascarados) e resposta
 * (status, duração). O corpo da resposta não é lido aqui para não consumir o stream.
 */
export declare function debugFetch(dbg: IntegrationDebugger, label: string, url: string, init?: RequestInit & {
    next?: {
        revalidate?: number;
    };
}, 
/** URL e corpo como devem aparecer no debug (ex.: texto do usuário mascarado); padrão: os reais. */
logged?: {
    url?: string;
    body?: string;
}): Promise<Response>;
