// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
const AiConsumptionSchema = new Schema({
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
        default: null,
    },
    tokenDetails: { type: Schema.Types.Mixed, default: undefined },
    listCost: { type: Schema.Types.Mixed, default: undefined },
    createdAt: { type: Date, default: () => new Date() },
}, { collection: "ai_consumption_logs", versionKey: false });
AiConsumptionSchema.index({ provider: 1, createdAt: -1 });
AiConsumptionSchema.index({ provider: 1, origin: 1, createdAt: -1 });
AiConsumptionSchema.index({ provider: 1, apiKeyId: 1, createdAt: -1 });
AiConsumptionSchema.index({ origin: 1, subject: 1 });
// Taxa de cache por agente e período (OPE-205).
AiConsumptionSchema.index({ origin: 1, createdAt: -1 });
AiConsumptionSchema.index({ apiKeyId: 1, createdAt: 1 });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiConsumption;
}
export const AiConsumption = mongoose.models.AiConsumption || mongoose.model("AiConsumption", AiConsumptionSchema);
