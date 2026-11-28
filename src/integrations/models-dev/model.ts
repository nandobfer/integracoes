// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"

/**
 * Último catálogo de preços bom de cada fonte pública (ex.: `models.dev`). Só os preços usados;
 * é a cópia que vale quando a fonte não responde (inclusive depois de um reinício).
 */
export interface IAiPriceCatalog {
    source: string
    data: unknown
    fetchedAt: Date
}

const AiPriceCatalogSchema = new Schema<IAiPriceCatalog>(
    {
        source: { type: String, required: true, unique: true },
        data: { type: Schema.Types.Mixed, default: null },
        fetchedAt: { type: Date, default: () => new Date() },
    },
    { collection: "ai_price_catalogs", versionKey: false, minimize: false },
)

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiPriceCatalog
}

export const AiPriceCatalog: Model<IAiPriceCatalog> = (mongoose.models.AiPriceCatalog as Model<IAiPriceCatalog>) || mongoose.model<IAiPriceCatalog>("AiPriceCatalog", AiPriceCatalogSchema)
