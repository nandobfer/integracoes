import { AiCustomProvider } from "../custom/model.js";
import { iaServerHooks } from "../server-config.js";
import { AiConsumption } from "./AiConsumption.js";
import { AiFeatureSetting } from "./AiFeatureSetting.js";
import { AiModelFavorite } from "./AiModelFavorite.js";
import { AiPriceCatalog } from "./AiPriceCatalog.js";
import { AiSubscriptionDay } from "./AiSubscriptionDay.js";
import { AiUsageLog } from "./AiUsageLog.js";
import { FxRateDaily } from "./FxRateDaily.js";
/**
 * Modelos dos dados de IA (consumo, favoritos, preços, PTAX, uso diário das assinaturas, uso do JEV, provedores
 * customizados e a configuração dos agentes do app). O padrão são os modelos Mongoose da biblioteca, nas coleções de sempre; o app troca qualquer um por
 * `configureIaServer({ models })` (ex.: outra coleção ou outro schema). Os agregadores de consumo usam pipelines
 * do MongoDB: um modelo trocado precisa aceitar a mesma API do Mongoose.
 */
const DEFAULT_IA_MODELS = { AiConsumption, AiModelFavorite, AiPriceCatalog, AiSubscriptionDay, AiUsageLog, FxRateDaily, AiCustomProvider, AiFeatureSetting };
export function iaModels() {
    return { ...DEFAULT_IA_MODELS, ...iaServerHooks().models };
}
