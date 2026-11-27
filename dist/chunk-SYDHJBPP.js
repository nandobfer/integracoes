"use client";

// src/react/runtime.ts
var current = null;
function setClientRuntime(runtime) {
  current = runtime;
}
function clientRuntime() {
  if (!current) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
  return current;
}
var integrationsApi = () => clientRuntime().api;
function apiUrl(path) {
  const base = clientRuntime().apiBasePath.replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
function isRealtimeAvailable() {
  return current?.realtime?.isAvailable() === true;
}
function apiErrorMessage(error, fallback = "N\xE3o foi poss\xEDvel concluir a a\xE7\xE3o.") {
  const response = error?.response;
  const message = response?.data?.error;
  return typeof message === "string" && message ? message : fallback;
}
function appChannel() {
  return current?.appChannel ?? "private-app";
}
function acquireChannel(channel) {
  return clientRuntime().realtime.acquire(channel);
}
function releaseChannel(channel) {
  clientRuntime().realtime?.release(channel);
}
function unwrapApi(response) {
  if (!response.success || response.data === void 0) throw new Error(response.error ?? "Resposta inv\xE1lida");
  return response.data;
}

export {
  setClientRuntime,
  clientRuntime,
  integrationsApi,
  apiUrl,
  isRealtimeAvailable,
  apiErrorMessage,
  appChannel,
  acquireChannel,
  releaseChannel,
  unwrapApi
};
