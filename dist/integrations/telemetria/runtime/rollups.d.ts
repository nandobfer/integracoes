import { type TelemetryErrorType, type TelemetryOperationDef, type TelemetryOutcome, type TelemetrySide } from "../catalog";
import { type TelemetryRejection, type TelemetryReleaseRef } from "../protocol";
export interface TelemetryRollup {
    /** Início da hora (epoch em ms). */
    hour: number;
    release: TelemetryReleaseRef;
    operation: string;
    side: TelemetrySide;
    outcome: TelemetryOutcome;
    errorType: TelemetryErrorType | null;
    /** Medições recebidas. */
    count: number;
    /** Total estimado sem a amostragem (cada medição vale 1 / amostragem). */
    estimated: number;
    totalMs: number;
    /** Contagem por faixa de `TELEMETRY_BUCKETS` (não cumulativa; a última é a sem limite). */
    buckets: number[];
}
/** O que a própria coleta perdeu e gastou na hora. */
export interface TelemetryTransport {
    hour: number;
    batches: number;
    dropped: number;
    failed: number;
    refused: number;
    sends: number;
    sendMs: number;
    /** Lotes recusados na validação. */
    rejected: number;
    /** Os mesmos lotes, por motivo. */
    rejectedBy: Partial<Record<TelemetryRejection, number>>;
    /** Medições sem espaço por causa do limite de séries. */
    limited: number;
}
export interface TelemetryDrain {
    rollups: TelemetryRollup[];
    transport: TelemetryTransport[];
}
export interface RollupsState {
    rollups: Map<string, TelemetryRollup>;
    transport: Map<number, TelemetryTransport>;
}
export declare const createRollupsState: () => RollupsState;
export declare const hourOf: (now: number) => number;
export declare function addTransport(state: RollupsState, hour: number, values: Partial<Omit<TelemetryTransport, "hour">>): void;
export interface Measurement {
    operation: TelemetryOperationDef;
    outcome: TelemetryOutcome;
    errorType: TelemetryErrorType | null;
    durationMs: number;
    sampleRate: number;
    release: TelemetryReleaseRef;
}
export declare function addRollup(state: RollupsState, now: number, measurement: Measurement): void;
/** Retira o que está pendente para gravar. */
export declare function drainRollups(state: RollupsState): TelemetryDrain;
/** Devolve o que não foi gravado, somando ao que chegou depois e respeitando o limite. */
export declare function restoreRollups(state: RollupsState, drain: TelemetryDrain): void;
