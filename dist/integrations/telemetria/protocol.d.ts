import type { TelemetryErrorType, TelemetryOutcome } from "./catalog";
/** Lote que o navegador (ou outra linguagem) envia ao backend da aplicação. Módulo puro, sem validação. */
export declare const TELEMETRY_PROTOCOL_VERSION = 1;
export declare const TELEMETRY_CLIENT_LIMITS: {
    /** Sinais aguardando envio; acima disso, o mais antigo é descartado e contado como perda. */
    readonly queue: 100;
    /** Sinais por lote. */
    readonly batch: 20;
    readonly flushMs: 10000;
    readonly timeoutMs: 5000;
    readonly attempts: 3;
    /** Espera antes da 2ª e da 3ª tentativas. */
    readonly retryMs: readonly [5000, 15000];
    /** Pausa depois da última tentativa ou de uma recusa de acesso. */
    readonly pauseMs: number;
};
export declare const TELEMETRY_SERVER_LIMITS: {
    /** Corpo de um lote. */
    readonly bodyBytes: number;
    /** Lotes por minuto por sessão. */
    readonly batchesPerMinute: 30;
    /** Séries por processo, sem `maxSeries`. */
    readonly series: 500;
    /** Maior `maxSeries` aceito. O Prometheus costuma recusar a coleta inteira acima de 5.000 amostras. */
    readonly maxSeries: 2000;
    /** Intervalo de gravação dos resumos e de releitura da configuração. */
    readonly flushMs: 15000;
};
/** Maior duração aceita (10 min): acima disso, vale o teto. */
export declare const TELEMETRY_MAX_DURATION_MS = 600000;
/** Motivos fixos de recusa de um lote: sessão, origem, frequência, formato, tamanho e conteúdo. */
export declare const TELEMETRY_REJECTIONS: readonly ["unauthorized", "origin", "rate", "type", "size", "schema"];
export type TelemetryRejection = (typeof TELEMETRY_REJECTIONS)[number];
export interface TelemetryReleaseRef {
    version: string | null;
    buildId: string | null;
}
export interface TelemetrySignal {
    operation: string;
    outcome: TelemetryOutcome;
    /** Só com `outcome: "error"`. */
    errorType?: TelemetryErrorType;
    durationMs: number;
    /** Amostragem em vigor na interação (0 a 1). */
    sampleRate: number;
}
/** O que a própria coleta perdeu e gastou desde o último lote aceito. Nunca vira sinal. */
export interface TelemetryLoss {
    /** Sinais descartados por fila cheia. */
    dropped: number;
    /** Sinais abandonados por falha de transporte: rede, prazo ou erro 5xx. */
    failed: number;
    /** Sinais abandonados porque o backend recusou o envio (4xx). */
    refused: number;
    /** Envios feitos e tempo gasto neles. */
    sends: number;
    sendMs: number;
}
export interface TelemetryBatch {
    v: typeof TELEMETRY_PROTOCOL_VERSION;
    /** Aleatório por lote: a repetição do mesmo lote não conta duas vezes. */
    id: string;
    release: TelemetryReleaseRef;
    loss: TelemetryLoss;
    signals: TelemetrySignal[];
}
/** Resposta do backend: a configuração em vigor vale já para o próximo sinal do navegador. */
export interface TelemetryIngestReply {
    enabled: boolean;
    sampleRate: number;
    accepted: number;
}
export interface TelemetrySettings {
    enabled: boolean;
    /** 0 a 1. */
    sampleRate: number;
}
export declare const emptyTelemetryLoss: () => TelemetryLoss;
export declare function normalizeSampleRate(value: unknown): number;
export declare const clampDuration: (ms: number) => number;
