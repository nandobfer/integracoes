// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
const FxRateDailySchema = new Schema({
    date: { type: String, required: true, unique: true },
    usdBrl: { type: Number, required: true },
    quotedDate: { type: String, required: true },
    fetchedAt: { type: Date, default: () => new Date() },
}, { collection: "fx_rates_daily", versionKey: false });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.FxRateDaily;
}
export const FxRateDaily = mongoose.models.FxRateDaily || mongoose.model("FxRateDaily", FxRateDailySchema);
