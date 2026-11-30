/**
 * Modelos dos dados de IA (consumo, favoritos, preços, PTAX, uso diário das assinaturas, uso do JEV, provedores
 * customizados e a configuração dos agentes do app). O padrão são os modelos Mongoose da biblioteca, nas coleções de sempre; o app troca qualquer um por
 * `configureIaServer({ models })` (ex.: outra coleção ou outro schema). Os agregadores de consumo usam pipelines
 * do MongoDB: um modelo trocado precisa aceitar a mesma API do Mongoose.
 */
declare const DEFAULT_IA_MODELS: {
    AiConsumption: import("mongoose").Model<import("./AiConsumption").IAiConsumption, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiConsumption").IAiConsumption, {}, import("mongoose").DefaultSchemaOptions> & import("./AiConsumption").IAiConsumption & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiConsumption").IAiConsumption & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiModelFavorite: import("mongoose").Model<import("./AiModelFavorite").IAiModelFavorite, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiModelFavorite").IAiModelFavorite, {}, import("mongoose").DefaultSchemaOptions> & import("./AiModelFavorite").IAiModelFavorite & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiModelFavorite").IAiModelFavorite & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiPriceCatalog: import("mongoose").Model<import("./AiPriceCatalog").IAiPriceCatalog, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiPriceCatalog").IAiPriceCatalog, {}, import("mongoose").DefaultSchemaOptions> & import("./AiPriceCatalog").IAiPriceCatalog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiPriceCatalog").IAiPriceCatalog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiSubscriptionDay: import("mongoose").Model<import("./AiSubscriptionDay").IAiSubscriptionDay, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiSubscriptionDay").IAiSubscriptionDay, {}, import("mongoose").DefaultSchemaOptions> & import("./AiSubscriptionDay").IAiSubscriptionDay & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiSubscriptionDay").IAiSubscriptionDay & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiUsageLog: import("mongoose").Model<import("./AiUsageLog").IAiUsageLog, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiUsageLog").IAiUsageLog, {}, import("mongoose").DefaultSchemaOptions> & import("./AiUsageLog").IAiUsageLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiUsageLog").IAiUsageLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    FxRateDaily: import("mongoose").Model<import("./FxRateDaily").IFxRateDaily, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./FxRateDaily").IFxRateDaily, {}, import("mongoose").DefaultSchemaOptions> & import("./FxRateDaily").IFxRateDaily & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./FxRateDaily").IFxRateDaily & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiCustomProvider: import("mongoose").Model<import("../custom/model").IAiCustomProvider, {}, {}, {}, import("mongoose").Document<unknown, {}, import("../custom/model").IAiCustomProvider, {}, import("mongoose").DefaultSchemaOptions> & import("../custom/model").IAiCustomProvider & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("../custom/model").IAiCustomProvider & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    AiFeatureSetting: import("mongoose").Model<import("./AiFeatureSetting").IAiFeatureSetting, {}, {}, {}, import("mongoose").Document<unknown, {}, import("./AiFeatureSetting").IAiFeatureSetting, {}, import("mongoose").DefaultSchemaOptions> & import("./AiFeatureSetting").IAiFeatureSetting & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        id: string;
    }, any, import("./AiFeatureSetting").IAiFeatureSetting & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
};
export type IaModels = typeof DEFAULT_IA_MODELS;
export declare function iaModels(): IaModels;
export {};
