import mongoose, { Schema } from "mongoose";
import { auditFields } from "./audit-fields.js";
/**
 * Modelos Mongoose da central. Coleções e formatos IGUAIS aos que o Opex, o Zaturno e o dndicas já
 * gravam — trocar de código não muda nenhum documento. `mongoose` é dependência de par: os modelos
 * ficam no mesmo singleton que o app conecta.
 */
/** Reaproveita o modelo já registrado (HMR do Next). O cast evita a instanciação genérica cara dos tipos do Mongoose. */
export function reuseModel(name, schema) {
    if (process.env.NODE_ENV === "development")
        delete mongoose.models[name];
    const existing = mongoose.models[name];
    return existing ?? mongoose.model(name, schema);
}
const reuse = reuseModel;
const IntegrationSchema = new Schema({
    integrationId: { type: String, required: true, unique: true, index: true },
    environment: { type: String, enum: ["interno", "externo"], required: true },
    debugMode: { type: Boolean, default: false },
    swaggerUrl: { type: String, default: null },
    publicValues: { type: Schema.Types.Mixed, default: {} },
    secretValues: { type: Schema.Types.Mixed, default: {} },
    apiKeys: { type: [Schema.Types.Mixed], default: undefined },
    activeApiKeyId: { type: String, default: undefined },
    selectedApiKeyIds: { type: [String], default: undefined },
}, { collection: "integration_configs", minimize: false });
IntegrationSchema.plugin(auditFields);
export const Integration = reuse("Integration", IntegrationSchema);
const IntegrationStatusSchema = new Schema({
    integrationId: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ["ok", "warn", "error", "unknown"], required: true },
    latencyMs: { type: Number },
    message: { type: String },
    checkedAt: { type: Date, required: true },
    source: { type: String, enum: ["manual", "scheduler"], required: true },
    runningSince: { type: Date, default: null },
}, { collection: "integration_statuses", versionKey: false });
export const IntegrationStatus = reuse("IntegrationStatus", IntegrationStatusSchema);
// ---------------------------------------------------------------------------
// integration_logs (TTL 48 h)
// ---------------------------------------------------------------------------
export const INTEGRATION_LOG_TTL_SECONDS = 48 * 60 * 60;
const IntegrationLogSchema = new Schema({
    integrationId: { type: String, required: true },
    level: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    ts: { type: Date, required: true, default: Date.now },
    instance: { type: String },
}, { collection: "integration_logs", versionKey: false });
IntegrationLogSchema.index({ ts: 1 }, { expireAfterSeconds: INTEGRATION_LOG_TTL_SECONDS });
IntegrationLogSchema.index({ integrationId: 1, ts: -1 });
export const IntegrationLog = reuse("IntegrationLog", IntegrationLogSchema);
const CronJobStateSchema = new Schema({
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
}, { collection: "integration_cron_jobs", versionKey: false });
export const CronJobState = reuse("CronJobState", CronJobStateSchema);
// ---------------------------------------------------------------------------
// api_tokens (API interna)
// ---------------------------------------------------------------------------
/**
 * Token de sistema da API interna. Guarda só o HASH (SHA-256) — o valor aparece uma única vez, ao
 * gerar — e o prefixo visível. Revogado não volta. `escopos` ausente = token legado.
 */
const apiTokenSchema = new Schema({
    nome: { type: String, trim: true, required: true, maxlength: 60 },
    prefixo: { type: String, required: true },
    hash: { type: String, required: true },
    escopos: { type: [String], default: undefined },
    expiraEm: { type: Date, default: null },
    ultimoUsoEm: { type: Date, default: null },
    revogadoEm: { type: Date, default: null },
}, { collection: "api_tokens" });
apiTokenSchema.plugin(auditFields);
apiTokenSchema.index({ revogadoEm: 1, createdAt: -1 });
apiTokenSchema.index({ hash: 1 }, { unique: true });
export const ApiToken = reuse("ApiToken", apiTokenSchema);
