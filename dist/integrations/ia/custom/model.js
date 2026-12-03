import { Schema } from "mongoose";
import { reuseModel } from "../../../mongoose/core-models.js";
import { AI_CUSTOM_END_USER_FIELD_DEFAULT } from "./pure.js";
const ModelSchema = new Schema({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false });
const EndUserIdSchema = new Schema({ enabled: { type: Boolean, default: false }, field: { type: String, default: AI_CUSTOM_END_USER_FIELD_DEFAULT } }, { _id: false });
const AiCustomProviderSchema = new Schema({
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    baseUrl: { type: String, required: true },
    manualModels: { type: [ModelSchema], default: [] },
    extraBodyJson: { type: String, default: null },
    endUserId: { type: EndUserIdSchema, default: () => ({ enabled: false, field: AI_CUSTOM_END_USER_FIELD_DEFAULT }) },
    fallbackEndUserId: { type: String },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
}, { collection: "ai_custom_providers", versionKey: false, timestamps: true });
export const AiCustomProvider = reuseModel("AiCustomProvider", AiCustomProviderSchema);
