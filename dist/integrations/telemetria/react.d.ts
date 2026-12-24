import { type ReactNode } from "react";
import { type TelemetryClient, type TelemetryClientOptions } from "./browser";
/**
 * Cria o cliente uma vez e aplica `enabled`/`sampleRate` a cada mudança, sem recarregar a página. As demais opções
 * valem só na criação.
 */
export declare function useTelemetryClient<Name extends string>(options: TelemetryClientOptions<Name>): TelemetryClient<Name>;
export declare function TelemetryProvider<Name extends string>({ client, children }: {
    client: TelemetryClient<Name>;
    children: ReactNode;
}): import("react").JSX.Element;
/** Cliente do provider mais próximo; sem provider, um cliente sem efeito. */
export declare function useTelemetry<Name extends string = string>(): TelemetryClient<Name>;
