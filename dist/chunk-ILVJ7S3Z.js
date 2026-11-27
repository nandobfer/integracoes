import { Schema, models, model } from 'mongoose';

// src/integrations/ia/models/AiUsageLog.ts
var AiUsageLogSchema = new Schema(
  {
    feature: { type: String, required: true, index: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    subject: { type: String, default: null },
    ok: { type: Boolean, required: true },
    error: { type: String, default: null },
    inputTokens: { type: Number, default: null },
    outputTokens: { type: Number, default: null },
    totalTokens: { type: Number, default: null },
    costUsd: { type: Number, default: null },
    usageSource: { type: String, enum: ["api", "historical-allocation", null], default: null },
    inputPricePerMillionUsd: { type: Number, default: null },
    reconciliationBatch: { type: String, default: null },
    reconciledAt: { type: Date, default: null },
    durationMs: { type: Number, required: true },
    apiKeyId: { type: String, default: null },
    createdAt: { type: Date, default: () => /* @__PURE__ */ new Date(), expires: 60 * 60 * 24 * 90 }
  },
  { collection: "ai_usage_logs", versionKey: false }
);
AiUsageLogSchema.index({ provider: 1, createdAt: -1 });
AiUsageLogSchema.index({ provider: 1, apiKeyId: 1, createdAt: -1 });
if (process.env.NODE_ENV === "development") {
  delete models.AiUsageLog;
}
var AiUsageLog = models.AiUsageLog || model("AiUsageLog", AiUsageLogSchema);

export { AiUsageLog };
