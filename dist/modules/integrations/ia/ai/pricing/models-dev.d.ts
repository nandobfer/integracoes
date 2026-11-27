import { ModelPrice } from './types.js';

/**
 * Catálogo de preços do models.dev (módulo PURO, OPE-203): `GET https://models.dev/api.json` devolve
 * `{ [provedor]: { models: { [modelo]: { cost: { input, output, cache_read?, cache_write?, tiers?, context_over_200k? } } } } }`
 * (conferido em 26/11/2026). `tiers` traz as faixas de contexto longo (`tier: { type: "context", size }`: a base vale até
 * `size` tokens de entrada); sem `tiers`, `context_over_200k` é a faixa acima de 200 mil.
 */
declare const MODELS_DEV_DEFAULT_URL = "https://models.dev/api.json";
/** Provedor do Opex → provedor no models.dev. */
declare const MODELS_DEV_PROVIDERS: {
    readonly anthropic: "anthropic";
    readonly openai: "openai";
    readonly gemini: "google";
};
type ModelsDevProvider = keyof typeof MODELS_DEV_PROVIDERS;
declare function isModelsDevProvider(provider: string): provider is ModelsDevProvider;
interface ModelsDevCost {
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
type ModelsDevCatalog = Partial<Record<ModelsDevProvider, Record<string, ModelsDevCost>>>;
/** Reduz o `api.json` aos custos dos provedores usados; formato inesperado vira catálogo vazio. */
declare function parseModelsDevCatalog(body: unknown): ModelsDevCatalog;
/** Preço do modelo no catálogo; `null` se o provedor ou o modelo não estão lá. */
declare function modelsDevPrice(catalog: ModelsDevCatalog, provider: string, model: string, catalogAt: string | null): ModelPrice | null;

export { MODELS_DEV_DEFAULT_URL, MODELS_DEV_PROVIDERS, type ModelsDevCatalog, type ModelsDevCost, type ModelsDevProvider, isModelsDevProvider, modelsDevPrice, parseModelsDevCatalog };
