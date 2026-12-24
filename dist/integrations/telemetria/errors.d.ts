import type { TelemetryErrorType } from "./catalog";
export declare function telemetryErrorTypeOfStatus(status: number): TelemetryErrorType;
/** Serve ao `fetch`, ao axios, a erros com `status` e a códigos de rede do Node. */
export declare function telemetryErrorType(error: unknown): TelemetryErrorType;
/** Cancelamento (troca de tela, nova busca): não é erro. */
export declare function isTelemetryCancellation(error: unknown): boolean;
