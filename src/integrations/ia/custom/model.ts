import { Schema, type Model } from "mongoose"
import { reuseModel } from "../../../mongoose/core-models"
import type { AiCustomModel } from "./pure"

/** Cadastro dos provedores de IA customizados (`ai_custom_providers`); a configuração fica em `integration_configs`. */
export interface IAiCustomProvider {
    slug: string
    name: string
    baseUrl: string
    manualModels: AiCustomModel[]
    createdBy: string
    updatedBy: string
    createdAt: Date
    updatedAt: Date
}

const ModelSchema = new Schema<AiCustomModel>({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false })

const AiCustomProviderSchema = new Schema<IAiCustomProvider>(
    {
        slug: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        baseUrl: { type: String, required: true },
        manualModels: { type: [ModelSchema], default: [] },
        createdBy: { type: String, required: true },
        updatedBy: { type: String, required: true },
    },
    { collection: "ai_custom_providers", versionKey: false, timestamps: true },
)

export const AiCustomProvider: Model<IAiCustomProvider> = reuseModel<IAiCustomProvider>("AiCustomProvider", AiCustomProviderSchema)
