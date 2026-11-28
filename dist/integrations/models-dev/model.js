// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
const AiPriceCatalogSchema = new Schema({
    source: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, default: null },
    fetchedAt: { type: Date, default: () => new Date() },
}, { collection: "ai_price_catalogs", versionKey: false, minimize: false });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiPriceCatalog;
}
export const AiPriceCatalog = mongoose.models.AiPriceCatalog || mongoose.model("AiPriceCatalog", AiPriceCatalogSchema);
