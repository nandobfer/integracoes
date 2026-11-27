/** Erro de regra de negócio com status HTTP (respondido como `{ success: false, error, code }`). Puro: vale no app inteiro. */
export class DomainError extends Error {
    status;
    code;
    details;
    constructor(status, message, code, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
        this.name = "DomainError";
    }
}
