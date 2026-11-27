export function warnResult(message) {
    return { status: "warn", message };
}
export class IntegrationTestError extends Error {
    constructor(message) {
        super(message);
        this.name = "IntegrationTestError";
    }
}
export function fail(message) {
    throw new IntegrationTestError(message);
}
/** Timeout por etapa, combinado ao sinal geral do teste. */
export function stepSignal(signal, ms = 10_000) {
    return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}
export function describeFetchError(error) {
    if (error instanceof Error) {
        if (error.name === "TimeoutError" || error.name === "AbortError")
            return "tempo limite excedido";
        const cause = error.cause;
        if (cause?.code)
            return `${cause.code}${cause.message ? ` (${cause.message})` : ""}`;
        return error.message;
    }
    return String(error);
}
