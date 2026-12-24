"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from "react";
import { createTelemetryClient, NOOP_TELEMETRY_CLIENT } from "./browser.js";
/** Camada React do cliente de telemetria. O núcleo (`/telemetria/browser`) funciona sem ela. */
const TelemetryContext = createContext(NOOP_TELEMETRY_CLIENT);
/**
 * Cria o cliente uma vez e aplica `enabled`/`sampleRate` a cada mudança, sem recarregar a página. As demais opções
 * valem só na criação.
 */
export function useTelemetryClient(options) {
    const [client] = useState(() => createTelemetryClient(options));
    const { enabled, sampleRate } = options;
    useEffect(() => client.configure({ enabled, sampleRate }), [client, enabled, sampleRate]);
    useEffect(() => client.attach(), [client]);
    return client;
}
export function TelemetryProvider({ client, children }) {
    return _jsx(TelemetryContext.Provider, { value: client, children: children });
}
/** Cliente do provider mais próximo; sem provider, um cliente sem efeito. */
export function useTelemetry() {
    return useContext(TelemetryContext);
}
