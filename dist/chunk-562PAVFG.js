import { Schema, models, model } from 'mongoose';

// src/integrations/ia/models/FxRateDaily.ts
var FxRateDailySchema = new Schema(
  {
    date: { type: String, required: true, unique: true },
    usdBrl: { type: Number, required: true },
    quotedDate: { type: String, required: true },
    fetchedAt: { type: Date, default: () => /* @__PURE__ */ new Date() }
  },
  { collection: "fx_rates_daily", versionKey: false }
);
if (process.env.NODE_ENV === "development") {
  delete models.FxRateDaily;
}
var FxRateDaily = models.FxRateDaily || model("FxRateDaily", FxRateDailySchema);

export { FxRateDaily };
