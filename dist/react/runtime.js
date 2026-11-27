"use client";
let current = null;
export function setClientRuntime(runtime) {
    current = runtime;
}
export function clientRuntime() {
    if (!current)
        throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
    return current;
}
/** Cliente HTTP da central (o do app). */
export const integrationsApi = () => clientRuntime().api;
/** Caminho absoluto da API (`/api/integrations/x` com o subcaminho do app). */
export function apiUrl(path) {
    const base = clientRuntime().apiBasePath.replace(/\/+$/, "");
    return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
export function isRealtimeAvailable() {
    return current?.realtime?.isAvailable() === true;
}
/** Mensagem de erro da API (corpo `{ error }`, padrão do axios ou do `fetch`), com fallback. */
export function apiErrorMessage(error, fallback = "Não foi possível concluir a ação.") {
    const response = error?.response;
    const message = response?.data?.error;
    return typeof message === "string" && message ? message : fallback;
}
/** Canal geral do app (eventos de tela, ex.: chaves de API e consumo). */
export function appChannel() {
    return current?.appChannel ?? "private-app";
}
export function acquireChannel(channel) {
    return clientRuntime().realtime.acquire(channel);
}
export function releaseChannel(channel) {
    clientRuntime().realtime?.release(channel);
}
/** Dados de uma resposta `ApiResponse` (lança com a mensagem do servidor quando falhou). */
export function unwrapApi(response) {
    if (!response.success || response.data === undefined)
        throw new Error(response.error ?? "Resposta inválida");
    return response.data;
}
