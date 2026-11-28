import { Schema, model, models } from "mongoose";
const AiPriceCatalogSchema = new Schema({
    source: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, default: null },
    fetchedAt: { type: Date, default: () => new Date() },
}, { collection: "ai_price_catalogs", versionKey: false, minimize: false });
if (process.env.NODE_ENV === "development") {
    delete models.AiPriceCatalog;
}
export const AiPriceCatalog = models.AiPriceCatalog || model("AiPriceCatalog", AiPriceCatalogSchema);
