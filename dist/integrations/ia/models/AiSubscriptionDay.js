// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
const AiSubscriptionDaySchema = new Schema({
    provider: { type: String, required: true },
    account: { type: String, required: true },
    keyIds: { type: [String], default: [] },
    date: { type: String, required: true },
    total: { type: Number, required: true },
    unit: { type: String, enum: ["usd", "credits"], required: true },
    partial: { type: Boolean, default: false },
    fetchedAt: { type: Date, default: () => new Date() },
}, { collection: "ai_subscription_days", versionKey: false });
AiSubscriptionDaySchema.index({ provider: 1, account: 1, date: 1 }, { unique: true });
AiSubscriptionDaySchema.index({ keyIds: 1, date: 1 });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiSubscriptionDay;
}
export const AiSubscriptionDay = mongoose.models.AiSubscriptionDay || mongoose.model("AiSubscriptionDay", AiSubscriptionDaySchema);
