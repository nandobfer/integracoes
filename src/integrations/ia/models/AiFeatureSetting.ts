// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"

/**
 * Configuração de cada feature/agente do app que usa IA (`ai_feature_settings`, OPE-230): um documento por `feature`
 * com `settings` livre, validado pelo schema Zod do agente no app. Mesma coleção e formato de antes da biblioteca.
 */
export interface IAiFeatureSetting {
    feature: string
    settings: Record<string, unknown>
    updatedAt: Date
    updatedBy: string
}

const AiFeatureSettingSchema = new Schema<IAiFeatureSetting>(
    {
        feature: { type: String, required: true, unique: true },
        settings: { type: Schema.Types.Mixed, default: {} },
        updatedAt: { type: Date, default: () => new Date() },
        updatedBy: { type: String, required: true },
    },
    { collection: "ai_feature_settings", versionKey: false, minimize: false },
)

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AiFeatureSetting
}

export const AiFeatureSetting: Model<IAiFeatureSetting> = (mongoose.models.AiFeatureSetting as Model<IAiFeatureSetting>) || mongoose.model<IAiFeatureSetting>("AiFeatureSetting", AiFeatureSettingSchema)
