import { Schema, type Model } from "mongoose"
import { reuseModel } from "../../../mongoose/core-models"
import { AI_CUSTOM_END_USER_FIELD_DEFAULT, type AiCustomEndUserId, type AiCustomModel } from "./pure"

/** Cadastro dos provedores de IA customizados (`ai_custom_providers`); a configuração fica em `integration_configs`. */
export interface IAiCustomProvider {
    slug: string
    name: string
    baseUrl: string
    manualModels: AiCustomModel[]
    /** Parâmetros extras como texto JSON (não `Mixed`: chaves com `$` ou `.` não esbarram no Mongo); `null` = nenhum. */
    extraBodyJson?: string | null
    endUserId?: AiCustomEndUserId
    /** Id de reserva do usuário final (UUID gerado na primeira geração que precisa dele); nunca sai no DTO. */
    fallbackEndUserId?: string
    createdBy: string
    updatedBy: string
    createdAt: Date
    updatedAt: Date
}

const ModelSchema = new Schema<AiCustomModel>({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false })

const EndUserIdSchema = new Schema<AiCustomEndUserId>({ enabled: { type: Boolean, default: false }, field: { type: String, default: AI_CUSTOM_END_USER_FIELD_DEFAULT } }, { _id: false })

const AiCustomProviderSchema = new Schema<IAiCustomProvider>(
    {
        slug: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        baseUrl: { type: String, required: true },
        manualModels: { type: [ModelSchema], default: [] },
        extraBodyJson: { type: String, default: null },
        endUserId: { type: EndUserIdSchema, default: () => ({ enabled: false, field: AI_CUSTOM_END_USER_FIELD_DEFAULT }) },
        fallbackEndUserId: { type: String },
        createdBy: { type: String, required: true },
        updatedBy: { type: String, required: true },
    },
    { collection: "ai_custom_providers", versionKey: false, timestamps: true },
)

export const AiCustomProvider: Model<IAiCustomProvider> = reuseModel<IAiCustomProvider>("AiCustomProvider", AiCustomProviderSchema)
