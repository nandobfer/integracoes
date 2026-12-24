import type { TelemetryErrorType } from "./catalog"

/** Categoria fechada de um erro. A mensagem, o corpo e o caminho do erro nunca são lidos. */

const BY_STATUS: Record<number, TelemetryErrorType> = {
    400: "validation",
    401: "unauthorized",
    403: "unauthorized",
    404: "not_found",
    408: "timeout",
    409: "conflict",
    410: "not_found",
    413: "validation",
    415: "validation",
    422: "validation",
    429: "rate_limited",
    504: "timeout",
}

export function telemetryErrorTypeOfStatus(status: number): TelemetryErrorType {
    return BY_STATUS[status] ?? (status >= 500 ? "server" : status >= 400 ? "validation" : "unknown")
}

interface ErrorShape {
    name?: unknown
    code?: unknown
    status?: unknown
    response?: { status?: unknown } | null
    cause?: { code?: unknown } | null
}

const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT"])
const NETWORK_CODES = new Set(["ERR_NETWORK", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EAI_AGAIN", "EPIPE"])

/** Serve ao `fetch`, ao axios, a erros com `status` e a códigos de rede do Node. */
export function telemetryErrorType(error: unknown): TelemetryErrorType {
    if (typeof error !== "object" || error === null) return "unknown"
    const shape = error as ErrorShape
    const status = shape.response?.status ?? shape.status
    if (typeof status === "number" && status >= 400) return telemetryErrorTypeOfStatus(status)
    const code = String(shape.code ?? shape.cause?.code ?? "")
    if (shape.name === "TimeoutError" || TIMEOUT_CODES.has(code)) return "timeout"
    if (NETWORK_CODES.has(code) || (shape.name === "TypeError" && shape.cause !== undefined)) return "network"
    return "unknown"
}

/** Cancelamento (troca de tela, nova busca): não é erro. */
export function isTelemetryCancellation(error: unknown): boolean {
    if (typeof error !== "object" || error === null) return false
    const { name, code } = error as ErrorShape
    return name === "AbortError" || name === "CanceledError" || code === "ERR_CANCELED"
}
