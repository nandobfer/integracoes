// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"

/**
 * Cotação do dólar por dia (integração `fx_ptax`): PTAX de venda do Banco Central. Um documento por dia corrido
 * (`date`, calendário de Brasília); fim de semana e feriado guardam a cotação do último dia útil anterior
 * (`quotedDate`). Dia sem cotação conhecida não tem documento (o valor em R$ fica "indisponível").
 */
export interface IFxRateDaily {
    date: string
    usdBrl: number
    quotedDate: string
    fetchedAt: Date
}

const FxRateDailySchema = new Schema<IFxRateDaily>(
    {
        date: { type: String, required: true, unique: true },
        usdBrl: { type: Number, required: true },
        quotedDate: { type: String, required: true },
        fetchedAt: { type: Date, default: () => new Date() },
    },
    { collection: "fx_rates_daily", versionKey: false },
)

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.FxRateDaily
}

export const FxRateDaily: Model<IFxRateDaily> = (mongoose.models.FxRateDaily as Model<IFxRateDaily>) || mongoose.model<IFxRateDaily>("FxRateDaily", FxRateDailySchema)
