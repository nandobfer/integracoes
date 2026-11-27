/** Erro de regra de negócio com status HTTP (respondido como `{ success: false, error, code }`). Puro: vale no app inteiro. */
declare class DomainError extends Error {
    readonly status: number;
    readonly code?: string | undefined;
    readonly details?: unknown | undefined;
    constructor(status: number, message: string, code?: string | undefined, details?: unknown | undefined);
}

export { DomainError };
