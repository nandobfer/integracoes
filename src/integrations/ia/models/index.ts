import { AiCustomProvider } from "../custom/model"
import { iaServerHooks } from "../server-config"
import { AiConsumption } from "./AiConsumption"
import { AiFeatureSetting } from "./AiFeatureSetting"
import { AiModelFavorite } from "./AiModelFavorite"
import { AiPriceCatalog } from "./AiPriceCatalog"
import { AiSubscriptionDay } from "./AiSubscriptionDay"
import { AiUsageLog } from "./AiUsageLog"
import { FxRateDaily } from "./FxRateDaily"

/**
 * Modelos dos dados de IA (consumo, favoritos, preços, PTAX, uso diário das assinaturas, uso do JEV, provedores
 * customizados e a configuração dos agentes do app). O padrão são os modelos Mongoose da biblioteca, nas coleções de sempre; o app troca qualquer um por
 * `configureIaServer({ models })` (ex.: outra coleção ou outro schema). Os agregadores de consumo usam pipelines
 * do MongoDB: um modelo trocado precisa aceitar a mesma API do Mongoose.
 */
const DEFAULT_IA_MODELS = { AiConsumption, AiModelFavorite, AiPriceCatalog, AiSubscriptionDay, AiUsageLog, FxRateDaily, AiCustomProvider, AiFeatureSetting }

export type IaModels = typeof DEFAULT_IA_MODELS

export function iaModels(): IaModels {
    return { ...DEFAULT_IA_MODELS, ...iaServerHooks().models }
}
