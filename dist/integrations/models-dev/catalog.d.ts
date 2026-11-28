/** Catálogo público do models.dev. */
export declare const MODELS_DEV_DEFAULT_CATALOG_URL = "https://models.dev/api.json";
/** Preços em US$ por 1M de tokens; `null` = a fonte não informa (o cache lido é cobrado pelo preço de entrada). */
export interface PriceRates {
    inputPerMTok: number;
    outputPerMTok: number;
    cacheReadPerMTok: number | null;
    cacheWritePerMTok: number | null;
}
/** Faixa de preço por tamanho do contexto (entrada). `maxContext` nulo = sem teto (última faixa). */
export interface PriceTier {
    maxContext: number | null;
    rates: PriceRates;
}
/** Preço de um modelo no models.dev, com as faixas em ordem crescente de contexto. */
export interface ModelsDevPrice {
    source: "models.dev";
    tiers: PriceTier[];
    /** Quando o catálogo foi lido (ISO). */
    catalogAt: string | null;
}
/**
 * Catálogo de preços do models.dev (módulo PURO): `GET https://models.dev/api.json` devolve
 * `{ [provedor]: { models: { [modelo]: { cost: { input, output, cache_read?, cache_write?, tiers?, context_over_200k? } } } } }`
 * (conferido em 26/11/2026). `tiers` traz as faixas de contexto longo (`tier: { type: "context", size }`: a base vale até
 * `size` tokens de entrada); sem `tiers`, `context_over_200k` é a faixa acima de 200 mil.
 */
export declare const MODELS_DEV_DEFAULT_URL = "https://models.dev/api.json";
/** Provedor do app → provedor no models.dev. */
export declare const MODELS_DEV_PROVIDERS: {
    readonly anthropic: "anthropic";
    readonly openai: "openai";
    readonly gemini: "google";
};
export type ModelsDevProvider = keyof typeof MODELS_DEV_PROVIDERS;
export declare function isModelsDevProvider(provider: string): provider is ModelsDevProvider;
export interface ModelsDevCost {
    input?: number;
    output?: number;
    cache_read?: number;
    cache_write?: number;
    tiers?: {
        input?: number;
        output?: number;
        cache_read?: number;
        cache_write?: number;
        tier?: {
            type?: string;
            size?: number;
        };
    }[];
    context_over_200k?: {
        input?: number;
        output?: number;
        cache_read?: number;
        cache_write?: number;
    };
}
/** Só os custos dos provedores usados, por modelo (é o que vai para o cache e o banco). */
export type ModelsDevCatalog = Partial<Record<ModelsDevProvider, Record<string, ModelsDevCost>>>;
/** Reduz o `api.json` aos custos dos provedores usados; formato inesperado vira catálogo vazio. */
export declare function parseModelsDevCatalog(body: unknown): ModelsDevCatalog;
/** Preço do modelo no catálogo; `null` se o provedor ou o modelo não estão lá. */
export declare function modelsDevPrice(catalog: ModelsDevCatalog, provider: string, model: string, catalogAt: string | null): ModelsDevPrice | null;
