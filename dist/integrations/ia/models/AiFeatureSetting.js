// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
const AiFeatureSettingSchema = new Schema({
    feature: { type: String, required: true, unique: true },
    settings: { type: Schema.Types.Mixed, default: {} },
    updatedAt: { type: Date, default: () => new Date() },
    updatedBy: { type: String, required: true },
}, { collection: "ai_feature_settings", versionKey: false, minimize: false });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiFeatureSetting;
}
export const AiFeatureSetting = mongoose.models.AiFeatureSetting || mongoose.model("AiFeatureSetting", AiFeatureSettingSchema);
