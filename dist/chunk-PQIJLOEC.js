import { auditFields } from './chunk-G4XK5KMJ.js';
import mongoose, { Schema } from 'mongoose';

function reuseModel(name, schema) {
  if (process.env.NODE_ENV === "development") delete mongoose.models[name];
  const existing = mongoose.models[name];
  return existing ?? mongoose.model(name, schema);
}
var reuse = reuseModel;
var IntegrationSchema = new Schema(
  {
    integrationId: { type: String, required: true, unique: true, index: true },
    environment: { type: String, enum: ["interno", "externo"], required: true },
    debugMode: { type: Boolean, default: false },
    swaggerUrl: { type: String, default: null },
    publicValues: { type: Schema.Types.Mixed, default: {} },
    secretValues: { type: Schema.Types.Mixed, default: {} },
    apiKeys: { type: [Schema.Types.Mixed], default: void 0 },
    activeApiKeyId: { type: String, default: void 0 },
    selectedApiKeyIds: { type: [String], default: void 0 }
  },
  { collection: "integration_configs", minimize: false }
);
IntegrationSchema.plugin(auditFields);
var Integration = reuse("Integration", IntegrationSchema);
var IntegrationStatusSchema = new Schema(
  {
    integrationId: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ["ok", "warn", "error", "unknown"], required: true },
    latencyMs: { type: Number },
    message: { type: String },
    checkedAt: { type: Date, required: true },
    source: { type: String, enum: ["manual", "scheduler"], required: true },
    runningSince: { type: Date, default: null }
  },
  { collection: "integration_statuses", versionKey: false }
);
var IntegrationStatus = reuse("IntegrationStatus", IntegrationStatusSchema);
var INTEGRATION_LOG_TTL_SECONDS = 48 * 60 * 60;
var IntegrationLogSchema = new Schema(
  {
    integrationId: { type: String, required: true },
    level: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    ts: { type: Date, required: true, default: Date.now },
    instance: { type: String }
  },
  { collection: "integration_logs", versionKey: false }
);
IntegrationLogSchema.index({ ts: 1 }, { expireAfterSeconds: INTEGRATION_LOG_TTL_SECONDS });
IntegrationLogSchema.index({ integrationId: 1, ts: -1 });
var IntegrationLog = reuse("IntegrationLog", IntegrationLogSchema);
var CronJobStateSchema = new Schema(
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
    lastDurationMs: { type: Number, default: null }
  },
  { collection: "integration_cron_jobs", versionKey: false }
);
var CronJobState = reuse("CronJobState", CronJobStateSchema);
var apiTokenSchema = new Schema(
  {
    nome: { type: String, trim: true, required: true, maxlength: 60 },
    prefixo: { type: String, required: true },
    hash: { type: String, required: true },
    escopos: { type: [String], default: void 0 },
    expiraEm: { type: Date, default: null },
    ultimoUsoEm: { type: Date, default: null },
    revogadoEm: { type: Date, default: null }
  },
  { collection: "api_tokens" }
);
apiTokenSchema.plugin(auditFields);
apiTokenSchema.index({ revogadoEm: 1, createdAt: -1 });
apiTokenSchema.index({ hash: 1 }, { unique: true });
var ApiToken = reuse("ApiToken", apiTokenSchema);

export { ApiToken, CronJobState, INTEGRATION_LOG_TTL_SECONDS, Integration, IntegrationLog, IntegrationStatus, reuseModel };
