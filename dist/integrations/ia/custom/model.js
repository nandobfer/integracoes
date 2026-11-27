import { Schema } from "mongoose";
import { reuseModel } from "../../../mongoose/core-models.js";
const ModelSchema = new Schema({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false });
const AiCustomProviderSchema = new Schema({
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    baseUrl: { type: String, required: true },
    manualModels: { type: [ModelSchema], default: [] },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
}, { collection: "ai_custom_providers", versionKey: false, timestamps: true });
export const AiCustomProvider = reuseModel("AiCustomProvider", AiCustomProviderSchema);
