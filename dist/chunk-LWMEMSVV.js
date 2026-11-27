import { reuseModel } from './chunk-PQIJLOEC.js';
import { Schema } from 'mongoose';

var ModelSchema = new Schema({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false });
var AiCustomProviderSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    baseUrl: { type: String, required: true },
    manualModels: { type: [ModelSchema], default: [] },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true }
  },
  { collection: "ai_custom_providers", versionKey: false, timestamps: true }
);
var AiCustomProvider = reuseModel("AiCustomProvider", AiCustomProviderSchema);

export { AiCustomProvider };
