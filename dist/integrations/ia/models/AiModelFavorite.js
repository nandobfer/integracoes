import { Schema, model, models } from "mongoose";
const AiModelFavoriteSchema = new Schema({
    userId: { type: String, required: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
}, { collection: "ai_model_favorites", versionKey: false });
AiModelFavoriteSchema.index({ userId: 1, provider: 1, model: 1 }, { unique: true });
if (process.env.NODE_ENV === "development") {
    delete models.AiModelFavorite;
}
export const AiModelFavorite = models.AiModelFavorite || model("AiModelFavorite", AiModelFavoriteSchema);
