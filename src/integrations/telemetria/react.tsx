"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { createTelemetryClient, NOOP_TELEMETRY_CLIENT, type TelemetryClient, type TelemetryClientOptions } from "./browser"

/** Camada React do cliente de telemetria. O núcleo (`/telemetria/browser`) funciona sem ela. */

const TelemetryContext = createContext<TelemetryClient>(NOOP_TELEMETRY_CLIENT)

/**
 * Cria o cliente uma vez e aplica `enabled`/`sampleRate` a cada mudança, sem recarregar a página. As demais opções
 * valem só na criação.
 */
export function useTelemetryClient<Name extends string>(options: TelemetryClientOptions<Name>): TelemetryClient<Name> {
    const [client] = useState(() => createTelemetryClient(options))
    const { enabled, sampleRate } = options
    useEffect(() => client.configure({ enabled, sampleRate }), [client, enabled, sampleRate])
    useEffect(() => client.attach(), [client])
    return client
}

export function TelemetryProvider<Name extends string>({ client, children }: { client: TelemetryClient<Name>; children: ReactNode }) {
    return <TelemetryContext.Provider value={client as unknown as TelemetryClient}>{children}</TelemetryContext.Provider>
}

/** Cliente do provider mais próximo; sem provider, um cliente sem efeito. */
export function useTelemetry<Name extends string = string>(): TelemetryClient<Name> {
    return useContext(TelemetryContext) as unknown as TelemetryClient<Name>
}
