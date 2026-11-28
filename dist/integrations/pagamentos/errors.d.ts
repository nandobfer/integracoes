import type { GatewayErrorCode } from "./types";
/**
 * Erro do gateway, já normalizado pelo adapter. `detalhe` traz o texto do provedor (nunca a chave) e
 * `rota`, a rota que falhou — usada para citar a permissão que falta.
 */
export declare class GatewayError extends Error {
    readonly code: GatewayErrorCode;
    readonly detalhe: string | null;
    readonly rota: string | null;
    readonly permissao: string | null;
    constructor(code: GatewayErrorCode, options?: {
        detalhe?: string | null;
        rota?: string | null;
        permissao?: string | null;
    });
    /** Texto pronto para o admin (inclui a permissão quando a chave não tem acesso à rota). */
    describe(): string;
}
export declare function isGatewayError(error: unknown): error is GatewayError;
/** Falha transitória (vale tentar de novo depois). */
export declare function isTransientGatewayError(error: unknown): boolean;
