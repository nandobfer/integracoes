import type { ApiResponse } from "../core/api-types";
/**
 * Dependências do lado do navegador, entregues pelo app no `IntegrationsProvider`: cliente HTTP
 * (compatível com axios, `baseURL` já apontando para a API), realtime e o prefixo dos caminhos
 * montados à mão (streams NDJSON). Ficam num singleton de módulo para que hooks e funções fora da
 * árvore (ex.: intervalo de polling) leiam a mesma configuração.
 */
export interface IntegrationsHttpConfig {
    params?: Record<string, unknown> | null;
    /** Corpo de um `DELETE`. */
    data?: unknown;
    signal?: AbortSignal;
    headers?: Record<string, string>;
}
/** Subconjunto do axios usado pela central: `{ data }` com o corpo JSON. */
export interface IntegrationsHttpClient {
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
export interface RealtimeChannelHandle {
    bind(event: string, handler: (data: never) => void): void;
    unbind(event: string, handler: (data: never) => void): void;
    /** Client event (`client-*`), só em canais privados e de presença com client events ligados no servidor. */
    trigger?(event: string, data: unknown): boolean;
    /** Membros de um canal de presença (`presence-*`), como no `pusher-js`. */
    members?: RealtimePresenceMembers;
}
export interface RealtimePresenceMembers {
    count: number;
    me: {
        id: string;
        info: unknown;
    } | null;
    each(callback: (member: {
        id: string;
        info: unknown;
    }) => void): void;
}
export type RealtimeConnectionState = "connected" | "connecting" | "disconnected" | "unavailable";
/** Realtime do navegador (no Opex, o Pusher com contagem de referências por canal). */
export interface IntegrationsRealtimeClient {
    isAvailable(): boolean;
    acquire(channel: string): RealtimeChannelHandle;
    release(channel: string): void;
    /** Estado da conexão para o indicador do console de debug. */
    useConnectionState?(): RealtimeConnectionState;
}
export interface IntegrationsClientRuntime {
    api: IntegrationsHttpClient;
    /** Prefixo absoluto da API para `fetch` direto (streams), ex.: `/api` ou `/subcaminho/api`. */
    apiBasePath: string;
    realtime?: IntegrationsRealtimeClient;
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string;
}
export declare function setClientRuntime(runtime: IntegrationsClientRuntime): void;
export declare function clientRuntime(): IntegrationsClientRuntime;
/** Cliente HTTP da central (o do app). */
export declare const integrationsApi: () => IntegrationsHttpClient;
/** Caminho absoluto da API (`/api/integrations/x` com o subcaminho do app). */
export declare function apiUrl(path: string): string;
export declare function isRealtimeAvailable(): boolean;
/** Mensagem de erro da API (corpo `{ error }`, padrão do axios ou do `fetch`), com fallback. */
export declare function apiErrorMessage(error: unknown, fallback?: string): string;
/** Canal geral do app (eventos de tela, ex.: chaves de API e consumo). */
export declare function appChannel(): string;
export declare function acquireChannel(channel: string): RealtimeChannelHandle;
export declare function releaseChannel(channel: string): void;
/** Dados de uma resposta `ApiResponse` (lança com a mensagem do servidor quando falhou). */
export declare function unwrapApi<T>(response: ApiResponse<T>): T;
