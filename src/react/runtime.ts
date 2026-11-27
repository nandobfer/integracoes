/**
 * Dependências do lado do navegador, entregues pelo app no `IntegrationsProvider`: cliente HTTP
 * (compatível com axios, `baseURL` já apontando para a API), realtime e o prefixo dos caminhos
 * montados à mão (streams NDJSON). Ficam num singleton de módulo para que hooks e funções fora da
 * árvore (ex.: intervalo de polling) leiam a mesma configuração.
 */

export interface IntegrationsHttpConfig {
    params?: Record<string, unknown>
    signal?: AbortSignal
    headers?: Record<string, string>
}

/** Subconjunto do axios usado pela central: `{ data }` com o corpo JSON. */
export interface IntegrationsHttpClient {
    get<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{ data: T }>
    post<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{ data: T }>
    patch<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{ data: T }>
    put<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{ data: T }>
    delete<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{ data: T }>
}

export interface RealtimeChannelHandle {
    bind(event: string, handler: (data: never) => void): void
    unbind(event: string, handler: (data: never) => void): void
}

export type RealtimeConnectionState = "connected" | "connecting" | "disconnected" | "unavailable"

/** Realtime do navegador (no Opex, o Pusher com contagem de referências por canal). */
export interface IntegrationsRealtimeClient {
    isAvailable(): boolean
    acquire(channel: string): RealtimeChannelHandle
    release(channel: string): void
    /** Estado da conexão para o indicador do console de debug. */
    useConnectionState?(): RealtimeConnectionState
}

export interface IntegrationsClientRuntime {
    api: IntegrationsHttpClient
    /** Prefixo absoluto da API para `fetch` direto (streams), ex.: `/api` ou `/subcaminho/api`. */
    apiBasePath: string
    realtime?: IntegrationsRealtimeClient
}

let current: IntegrationsClientRuntime | null = null

export function setClientRuntime(runtime: IntegrationsClientRuntime): void {
    current = runtime
}

export function clientRuntime(): IntegrationsClientRuntime {
    if (!current) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>")
    return current
}

/** Cliente HTTP da central (o do app). */
export const integrationsApi = (): IntegrationsHttpClient => clientRuntime().api

/** Caminho absoluto da API (`/api/integrations/x` com o subcaminho do app). */
export function apiUrl(path: string): string {
    const base = clientRuntime().apiBasePath.replace(/\/+$/, "")
    return `${base}${path.startsWith("/") ? path : `/${path}`}`
}

export function isRealtimeAvailable(): boolean {
    return current?.realtime?.isAvailable() === true
}

/** Mensagem de erro da API (corpo `{ error }`, padrão do axios ou do `fetch`), com fallback. */
export function apiErrorMessage(error: unknown, fallback: string): string {
    const response = (error as { response?: { data?: unknown } } | null)?.response
    const message = (response?.data as { error?: unknown } | undefined)?.error
    return typeof message === "string" && message ? message : fallback
}
