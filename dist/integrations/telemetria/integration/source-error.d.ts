/** Falha ao ler uma fonte (Prometheus ou Umami). A mensagem é nossa: nunca leva corpo, URL nem credencial. */
export type TelemetrySourceFailure = "unconfigured" | "denied" | "transport";
export declare class TelemetrySourceError extends Error {
    readonly kind: TelemetrySourceFailure;
    constructor(kind: TelemetrySourceFailure, message: string);
}
/** `fetch` com prazo; falha de rede vira `transport`. O status fica com quem chama. */
export declare function fetchSource(source: string, url: string, init?: RequestInit, signal?: AbortSignal): Promise<Response>;
export declare function readJson(source: string, response: Response): Promise<unknown>;
