/** Falha ao ler uma fonte (Prometheus ou Umami). A mensagem é nossa: nunca leva corpo, URL nem credencial. */

export type TelemetrySourceFailure = "unconfigured" | "denied" | "transport"

export class TelemetrySourceError extends Error {
    constructor(
        readonly kind: TelemetrySourceFailure,
        message: string,
    ) {
        super(message)
        this.name = "TelemetrySourceError"
    }
}

const TIMEOUT_MS = 8_000

/** `fetch` com prazo; falha de rede vira `transport`. O status fica com quem chama. */
export async function fetchSource(source: string, url: string, init: RequestInit = {}, signal?: AbortSignal): Promise<Response> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS)
    try {
        return await fetch(url, { ...init, redirect: "error", signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    } catch (error) {
        const slow = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
        throw new TelemetrySourceError("transport", slow ? `${source} não respondeu a tempo` : `Não foi possível falar com ${source}. Confira o endereço e a rede do servidor`)
    }
}

export async function readJson(source: string, response: Response): Promise<unknown> {
    try {
        return await response.json()
    } catch {
        throw new TelemetrySourceError("transport", `${source} respondeu num formato inesperado. Confira o endereço`)
    }
}
