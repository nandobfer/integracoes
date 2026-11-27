/** Formatos padronizados de resposta da API (mesmos do Smart Desk + cursor). */
interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    code?: string;
    details?: unknown;
    message?: string;
}

/**
 * Dependências do lado do navegador, entregues pelo app no `IntegrationsProvider`: cliente HTTP
 * (compatível com axios, `baseURL` já apontando para a API), realtime e o prefixo dos caminhos
 * montados à mão (streams NDJSON). Ficam num singleton de módulo para que hooks e funções fora da
 * árvore (ex.: intervalo de polling) leiam a mesma configuração.
 */
interface IntegrationsHttpConfig {
    params?: Record<string, unknown> | null;
    /** Corpo de um `DELETE`. */
    data?: unknown;
    signal?: AbortSignal;
    headers?: Record<string, string>;
}
/** Subconjunto do axios usado pela central: `{ data }` com o corpo JSON. */
interface IntegrationsHttpClient {
    get<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    post<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    patch<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    put<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    delete<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
}
interface RealtimeChannelHandle {
    bind(event: string, handler: (data: never) => void): void;
    unbind(event: string, handler: (data: never) => void): void;
}
type RealtimeConnectionState = "connected" | "connecting" | "disconnected" | "unavailable";
/** Realtime do navegador (no Opex, o Pusher com contagem de referências por canal). */
interface IntegrationsRealtimeClient {
    isAvailable(): boolean;
    acquire(channel: string): RealtimeChannelHandle;
    release(channel: string): void;
    /** Estado da conexão para o indicador do console de debug. */
    useConnectionState?(): RealtimeConnectionState;
}
interface IntegrationsClientRuntime {
    api: IntegrationsHttpClient;
    /** Prefixo absoluto da API para `fetch` direto (streams), ex.: `/api` ou `/subcaminho/api`. */
    apiBasePath: string;
    realtime?: IntegrationsRealtimeClient;
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string;
}
declare function setClientRuntime(runtime: IntegrationsClientRuntime): void;
declare function clientRuntime(): IntegrationsClientRuntime;
/** Cliente HTTP da central (o do app). */
declare const integrationsApi: () => IntegrationsHttpClient;
/** Caminho absoluto da API (`/api/integrations/x` com o subcaminho do app). */
declare function apiUrl(path: string): string;
declare function isRealtimeAvailable(): boolean;
/** Mensagem de erro da API (corpo `{ error }`, padrão do axios ou do `fetch`), com fallback. */
declare function apiErrorMessage(error: unknown, fallback?: string): string;
/** Canal geral do app (eventos de tela, ex.: chaves de API e consumo). */
declare function appChannel(): string;
declare function acquireChannel(channel: string): RealtimeChannelHandle;
declare function releaseChannel(channel: string): void;
/** Dados de uma resposta `ApiResponse` (lança com a mensagem do servidor quando falhou). */
declare function unwrapApi<T>(response: ApiResponse<T>): T;

export { type IntegrationsClientRuntime, type IntegrationsHttpClient, type IntegrationsHttpConfig, type IntegrationsRealtimeClient, type RealtimeChannelHandle, type RealtimeConnectionState, acquireChannel, apiErrorMessage, apiUrl, appChannel, clientRuntime, integrationsApi, isRealtimeAvailable, releaseChannel, setClientRuntime, unwrapApi };
