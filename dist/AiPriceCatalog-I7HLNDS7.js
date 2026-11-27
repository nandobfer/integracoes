import { Schema, models, model } from 'mongoose';

// src/integrations/ia/models/AiPriceCatalog.ts
var AiPriceCatalogSchema = new Schema(
  {
    source: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, default: null },
    fetchedAt: { type: Date, default: () => /* @__PURE__ */ new Date() }
  },
  { collection: "ai_price_catalogs", versionKey: false, minimize: false }
);
if (process.env.NODE_ENV === "development") {
  delete models.AiPriceCatalog;
}
var AiPriceCatalog = models.AiPriceCatalog || model("AiPriceCatalog", AiPriceCatalogSchema);

export { AiPriceCatalog };
