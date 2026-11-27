import { Schema, models, model } from 'mongoose';

// src/integrations/ia/models/AiConsumption.ts
var AiConsumptionSchema = new Schema(
  {
    dedupKey: { type: String, required: true, unique: true },
    provider: { type: String, required: true },
    origin: { type: String, required: true },
    subject: { type: String, default: null },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: null },
    outputTokens: { type: Number, default: null },
    totalTokens: { type: Number, default: null },
    costUsd: { type: Number, default: null },
    apiKeyId: { type: String, default: null },
    billing: {
      type: new Schema({ source: { type: String, default: null }, allowanceUsd: { type: Number, default: null }, listCostUsd: { type: Number, default: null } }, { _id: false }),
      default: null
    },
    tokenDetails: { type: Schema.Types.Mixed, default: void 0 },
    listCost: { type: Schema.Types.Mixed, default: void 0 },
    createdAt: { type: Date, default: () => /* @__PURE__ */ new Date() }
  },
  { collection: "ai_consumption_logs", versionKey: false }
);
AiConsumptionSchema.index({ provider: 1, createdAt: -1 });
AiConsumptionSchema.index({ provider: 1, origin: 1, createdAt: -1 });
AiConsumptionSchema.index({ provider: 1, apiKeyId: 1, createdAt: -1 });
AiConsumptionSchema.index({ origin: 1, subject: 1 });
AiConsumptionSchema.index({ origin: 1, createdAt: -1 });
AiConsumptionSchema.index({ apiKeyId: 1, createdAt: 1 });
if (process.env.NODE_ENV === "development") {
  delete models.AiConsumption;
}
var AiConsumption = models.AiConsumption || model("AiConsumption", AiConsumptionSchema);

export { AiConsumption };
