import { ModelPrice } from './types.js';

/**
 * Preço do catálogo do Command Code (módulo PURO, OPE-203): `GET /provider/v1/models?view=client` traz em cada modelo
 * `pricing: { inputCost, outputCost, cacheReadCost?, cacheWriteCost?, cacheWrite1hCost?, contextTiers? }`, em US$ por
 * 1M de tokens; `contextTiers: [{ maxContext?, rates }]` (a última faixa sem `maxContext`). Conferido em 26/11/2026.
 * A escrita de cache usa `cacheWriteCost` (TTL padrão de 5 min; o de 1 h não é distinguível na resposta).
 */
interface CommandCodePricingRates {
    inputCost?: number;
    outputCost?: number;
    cacheReadCost?: number;
    cacheWriteCost?: number;
    cacheWrite1hCost?: number;
}
interface CommandCodePricing extends CommandCodePricingRates {
    contextTiers?: {
        maxContext?: number | null;
        rates?: CommandCodePricingRates;
    }[];
}
/** Preço do modelo pelo `pricing` do catálogo; `null` sem preço. */
declare function commandCodePrice(pricing: CommandCodePricing | null | undefined, catalogAt: string | null): ModelPrice | null;

export { type CommandCodePricing, type CommandCodePricingRates, commandCodePrice };
