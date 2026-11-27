import { Model } from 'mongoose';

/**
 * Cotação do dólar por dia (OPE-203): PTAX de venda do Banco Central. Um documento por dia corrido
 * (`date`, calendário de Brasília); fim de semana e feriado guardam a cotação do último dia útil anterior
 * (`quotedDate`). Dia sem cotação conhecida não tem documento (o valor em R$ fica "indisponível").
 */
interface IFxRateDaily {
    date: string;
    usdBrl: number;
    quotedDate: string;
    fetchedAt: Date;
}
declare const FxRateDaily: Model<IFxRateDaily>;

export { FxRateDaily, type IFxRateDaily };
