import type { TelemetryErrorType, TelemetryOutcome } from "./catalog"

/** Lote que o navegador (ou outra linguagem) envia ao backend da aplicação. Módulo puro, sem validação. */

export const TELEMETRY_PROTOCOL_VERSION = 1

export const TELEMETRY_CLIENT_LIMITS = {
    /** Sinais aguardando envio; acima disso, o mais antigo é descartado e contado como perda. */
    queue: 100,
    /** Sinais por lote. */
    batch: 20,
    flushMs: 10_000,
    timeoutMs: 5_000,
    attempts: 3,
    /** Espera antes da 2ª e da 3ª tentativas. */
    retryMs: [5_000, 15_000],
    /** Pausa depois da última tentativa ou de uma recusa de acesso. */
    pauseMs: 5 * 60_000,
} as const

export const TELEMETRY_SERVER_LIMITS = {
    /** Corpo de um lote. */
    bodyBytes: 16 * 1024,
    /** Lotes por minuto por sessão. */
    batchesPerMinute: 30,
    /** Séries por processo, sem `maxSeries`. */
    series: 500,
    /** Maior `maxSeries` aceito. O Prometheus costuma recusar a coleta inteira acima de 5.000 amostras. */
    maxSeries: 2_000,
    /** Intervalo de gravação dos resumos e de releitura da configuração. */
    flushMs: 15_000,
} as const

/** Maior duração aceita (10 min): acima disso, vale o teto. */
export const TELEMETRY_MAX_DURATION_MS = 600_000

/** Motivos fixos de recusa de um lote: sessão, origem, frequência, formato, tamanho e conteúdo. */
export const TELEMETRY_REJECTIONS = ["unauthorized", "origin", "rate", "type", "size", "schema"] as const
export type TelemetryRejection = (typeof TELEMETRY_REJECTIONS)[number]

export interface TelemetryReleaseRef {
    version: string | null
    buildId: string | null
}

export interface TelemetrySignal {
    operation: string
    outcome: TelemetryOutcome
    /** Só com `outcome: "error"`. */
    errorType?: TelemetryErrorType
    durationMs: number
    /** Amostragem em vigor na interação (0 a 1). */
    sampleRate: number
}

/** O que a própria coleta perdeu e gastou desde o último lote aceito. Nunca vira sinal. */
export interface TelemetryLoss {
    /** Sinais descartados por fila cheia. */
    dropped: number
    /** Sinais abandonados por falha de transporte: rede, prazo ou erro 5xx. */
    failed: number
    /** Sinais abandonados porque o backend recusou o envio (4xx). */
    refused: number
    /** Envios feitos e tempo gasto neles. */
    sends: number
    sendMs: number
}

export interface TelemetryBatch {
    v: typeof TELEMETRY_PROTOCOL_VERSION
    /** Aleatório por lote: a repetição do mesmo lote não conta duas vezes. */
    id: string
    release: TelemetryReleaseRef
    loss: TelemetryLoss
    signals: TelemetrySignal[]
}

/** Resposta do backend: a configuração em vigor vale já para o próximo sinal do navegador. */
export interface TelemetryIngestReply {
    enabled: boolean
    sampleRate: number
    accepted: number
}

export interface TelemetrySettings {
    enabled: boolean
    /** 0 a 1. */
    sampleRate: number
}

export const emptyTelemetryLoss = (): TelemetryLoss => ({ dropped: 0, failed: 0, refused: 0, sends: 0, sendMs: 0 })

export function normalizeSampleRate(value: unknown): number {
    const rate = Number(value)
    return Number.isFinite(rate) ? Math.round(Math.min(1, Math.max(0, rate)) * 100) / 100 : 1
}

export const clampDuration = (ms: number) => (Number.isFinite(ms) ? Math.min(TELEMETRY_MAX_DURATION_MS, Math.max(0, Math.round(ms))) : 0)
