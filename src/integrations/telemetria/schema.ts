import { z } from "zod"
import { TELEMETRY_ERROR_TYPES, TELEMETRY_OUTCOMES, telemetryOutcomesOf, type TelemetryCatalog } from "./catalog"
import { TELEMETRY_CLIENT_LIMITS, TELEMETRY_MAX_DURATION_MS, TELEMETRY_PROTOCOL_VERSION, type TelemetryBatch } from "./protocol"

/** Versão e build: só letras, números e `. _ + -` (nunca texto livre). */
const releasePart = z
    .string()
    .regex(/^[A-Za-z0-9][A-Za-z0-9._+-]{0,79}$/)
    .nullable()
const counter = z.number().int().min(0).max(1_000_000)

/**
 * Validação do lote contra o catálogo do app. Objetos estritos: qualquer campo fora do contrato (texto digitado, id,
 * URL) recusa o lote inteiro. Só operações do navegador, com um resultado declarado, são aceitas de fora.
 */
export function telemetryBatchSchema(catalog: TelemetryCatalog): z.ZodType<TelemetryBatch> {
    const browserOperations = new Set(catalog.operations.filter((operation) => operation.side === "browser").map((operation) => operation.name))
    const signal = z
        .strictObject({
            operation: z.string().max(80).refine((name) => browserOperations.has(name)),
            outcome: z.enum(TELEMETRY_OUTCOMES),
            errorType: z.enum(TELEMETRY_ERROR_TYPES).optional(),
            durationMs: z.number().min(0).max(TELEMETRY_MAX_DURATION_MS),
            sampleRate: z.number().gt(0).max(1),
        })
        .refine((value) => (value.outcome === "error") === (value.errorType !== undefined))
        .refine((value) => {
            const operation = catalog.get(value.operation)
            return operation !== undefined && telemetryOutcomesOf(operation).includes(value.outcome)
        })
    return z.strictObject({
        v: z.literal(TELEMETRY_PROTOCOL_VERSION),
        id: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
        release: z.strictObject({ version: releasePart, buildId: releasePart }),
        loss: z.strictObject({ dropped: counter, failed: counter, refused: counter.default(0), sends: counter, sendMs: z.number().min(0).max(3_600_000) }),
        signals: z.array(signal).min(1).max(TELEMETRY_CLIENT_LIMITS.batch),
    })
}
