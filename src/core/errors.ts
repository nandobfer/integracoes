/** Erro de regra de negócio com status HTTP (respondido como `{ success: false, error, code }`). Puro: vale no app inteiro. */
export class DomainError extends Error {
    constructor(
        readonly status: number,
        message: string,
        readonly code?: string,
        readonly details?: unknown,
    ) {
        super(message)
        this.name = "DomainError"
    }
}

