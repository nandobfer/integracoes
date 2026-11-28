import mongoose, { Schema, type Document, type InferSchemaType, type Model, type Types } from "mongoose"
import type { PublicFieldValue } from "../core/fields"
import type { IntegrationHealthStatus } from "../core/dto"
import type { IntegrationLogLevel } from "../core/log-format"
import type { EncryptedSecret } from "../server/secret-box"
import { auditFields } from "./audit-fields"

/**
 * Modelos Mongoose da central. Coleções e formatos IGUAIS aos que o Opex, o Zaturno e o dndicas já
 * gravam — trocar de código não muda nenhum documento. `mongoose` é dependência de par: os modelos
 * ficam no mesmo singleton que o app conecta.
 */

/** Reaproveita o modelo já registrado (HMR do Next). O cast evita a instanciação genérica cara dos tipos do Mongoose. */
export function reuseModel<T>(name: string, schema: Schema): Model<T> {
    if (process.env.NODE_ENV === "development") delete mongoose.models[name]
    const existing = mongoose.models[name] as unknown as Model<T> | undefined
    return existing ?? (mongoose.model(name, schema) as unknown as Model<T>)
}
const reuse = reuseModel

// ---------------------------------------------------------------------------
// integration_configs
// ---------------------------------------------------------------------------

/**
 * Configuração persistida de uma integração. Um documento por `integrationId`.
 *
 * - `publicValues`: texto/número/booleano simples, visível e editável na tela.
 * - `secretValues`: segredos cifrados (AES-256-GCM). `null` = "limpo explicitamente" — distinto de
 *   chave ausente, que cai no ambiente.
 */
export interface IIntegration extends Document {
    integrationId: string
    /** Legado (`LEGACY_DOC_DEFAULTS`): gravado por compatibilidade com versões anteriores, não lido. */
    environment: "interno" | "externo"
    /** Legado: o debug é sempre ativo; o campo fica só por compatibilidade. */
    debugMode: boolean
    swaggerUrl?: string | null
    publicValues: Record<string, PublicFieldValue>
    secretValues: Record<string, EncryptedSecret | null>
    /** Chaveiro de chaves de API nomeadas; segredo cifrado como `secretValues`. */
    apiKeys?: { id: string; name: string; secret: EncryptedSecret; createdAt: Date; updatedAt: Date; createdBy?: string; billing?: unknown }[]
    /** Chave principal do chaveiro (`null` = nenhuma). */
    activeApiKeyId?: string | null
    /** Chaves em uso no rodízio, com a principal; ausente = só a principal. */
    selectedApiKeyIds?: string[]
    createdBy: string
    createdAt: Date
    updatedBy: string
    updatedAt: Date
}

const IntegrationSchema = new Schema(
    {
        integrationId: { type: String, required: true, unique: true, index: true },
        environment: { type: String, enum: ["interno", "externo"], required: true },
        debugMode: { type: Boolean, default: false },
        swaggerUrl: { type: String, default: null },
        publicValues: { type: Schema.Types.Mixed, default: {} },
        secretValues: { type: Schema.Types.Mixed, default: {} },
        apiKeys: { type: [Schema.Types.Mixed], default: undefined },
        activeApiKeyId: { type: String, default: undefined },
        selectedApiKeyIds: { type: [String], default: undefined },
    },
    { collection: "integration_configs", minimize: false },
)
IntegrationSchema.plugin(auditFields)

export const Integration = reuse<IIntegration>("Integration", IntegrationSchema)

// ---------------------------------------------------------------------------
// integration_statuses
// ---------------------------------------------------------------------------

/**
 * Último resultado do teste de conexão de cada integração. Separado da configuração de propósito: o
 * health check roda a cada poucos minutos e não pode reescrever `updatedBy/updatedAt` nem gerar
 * ruído de auditoria.
 */
export interface IIntegrationStatus extends Document {
    integrationId: string
    status: IntegrationHealthStatus
    latencyMs?: number
    message?: string
    checkedAt: Date
    source: "manual" | "scheduler"
    /** Início do teste em andamento; removido ao terminar. */
    runningSince?: Date | null
}

const IntegrationStatusSchema = new Schema(
    {
        integrationId: { type: String, required: true, unique: true, index: true },
        status: { type: String, enum: ["ok", "warn", "error", "unknown"], required: true },
        latencyMs: { type: Number },
        message: { type: String },
        checkedAt: { type: Date, required: true },
        source: { type: String, enum: ["manual", "scheduler"], required: true },
        runningSince: { type: Date, default: null },
    },
    { collection: "integration_statuses", versionKey: false },
)

export const IntegrationStatus = reuse<IIntegrationStatus>("IntegrationStatus", IntegrationStatusSchema)

// ---------------------------------------------------------------------------
// integration_logs (TTL 48 h)
// ---------------------------------------------------------------------------

export const INTEGRATION_LOG_TTL_SECONDS = 48 * 60 * 60

export interface IIntegrationLog extends Document {
    integrationId: string
    level: IntegrationLogLevel
    message: string
    data?: unknown
    ts: Date
    instance?: string
}

const IntegrationLogSchema = new Schema(
    {
        integrationId: { type: String, required: true },
        level: { type: String, required: true },
        message: { type: String, required: true },
        data: { type: Schema.Types.Mixed },
        ts: { type: Date, required: true, default: Date.now },
        instance: { type: String },
    },
    { collection: "integration_logs", versionKey: false },
)
IntegrationLogSchema.index({ ts: 1 }, { expireAfterSeconds: INTEGRATION_LOG_TTL_SECONDS })
IntegrationLogSchema.index({ integrationId: 1, ts: -1 })

export const IntegrationLog = reuse<IIntegrationLog>("IntegrationLog", IntegrationLogSchema)

// ---------------------------------------------------------------------------
// integration_cron_jobs
// ---------------------------------------------------------------------------

/**
 * Estado de execução de cada rotina do agendador. `lockedUntil` é o lease: só a instância que o
 * reivindica atomicamente executa a rotina. `scheduleSignature` detecta edição do agendamento.
 */
export interface ICronJobState extends Document {
    jobId: string
    scheduleSignature: string
    nextRunAt: Date
    lockedUntil?: Date | null
    lockedBy?: string | null
    lastRunAt?: Date | null
    lastFinishedAt?: Date | null
    lastStatus?: "ok" | "error" | null
    lastError?: string | null
    lastDurationMs?: number | null
}

const CronJobStateSchema = new Schema(
    {
        jobId: { type: String, required: true, unique: true, index: true },
        scheduleSignature: { type: String, required: true },
        nextRunAt: { type: Date, required: true, index: true },
        lockedUntil: { type: Date, default: null },
        lockedBy: { type: String, default: null },
        lastRunAt: { type: Date, default: null },
        lastFinishedAt: { type: Date, default: null },
        lastStatus: { type: String, enum: ["ok", "error", null], default: null },
        lastError: { type: String, default: null },
        lastDurationMs: { type: Number, default: null },
    },
    { collection: "integration_cron_jobs", versionKey: false },
)

export const CronJobState = reuse<ICronJobState>("CronJobState", CronJobStateSchema)

// ---------------------------------------------------------------------------
// api_tokens (API interna)
// ---------------------------------------------------------------------------

/**
 * Token de sistema da API interna. Guarda só o HASH (SHA-256) — o valor aparece uma única vez, ao
 * gerar — e o prefixo visível. Revogado não volta. `escopos` ausente = token legado.
 */
const apiTokenSchema = new Schema(
    {
        nome: { type: String, trim: true, required: true, maxlength: 60 },
        prefixo: { type: String, required: true },
        hash: { type: String, required: true },
        escopos: { type: [String], default: undefined },
        expiraEm: { type: Date, default: null },
        ultimoUsoEm: { type: Date, default: null },
        revogadoEm: { type: Date, default: null },
    },
    { collection: "api_tokens" },
)
apiTokenSchema.plugin(auditFields)
apiTokenSchema.index({ revogadoEm: 1, createdAt: -1 })
apiTokenSchema.index({ hash: 1 }, { unique: true })

export type IApiToken = InferSchemaType<typeof apiTokenSchema> & { _id: Types.ObjectId; createdAt?: Date }

export const ApiToken = reuse<IApiToken>("ApiToken", apiTokenSchema)
