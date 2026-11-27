const finite = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
function ratesOf(raw) {
    if (!raw || !finite(raw.inputCost) || !finite(raw.outputCost))
        return null;
    return {
        inputPerMTok: raw.inputCost,
        outputPerMTok: raw.outputCost,
        cacheReadPerMTok: finite(raw.cacheReadCost) ? raw.cacheReadCost : null,
        cacheWritePerMTok: finite(raw.cacheWriteCost) ? raw.cacheWriteCost : null,
    };
}
/** Preço do modelo pelo `pricing` do catálogo; `null` sem preço. */
export function commandCodePrice(pricing, catalogAt) {
    if (!pricing)
        return null;
    const tiers = [];
    for (const tier of pricing.contextTiers ?? []) {
        const rates = ratesOf(tier?.rates);
        if (rates)
            tiers.push({ maxContext: finite(tier.maxContext) ? tier.maxContext : null, rates });
    }
    tiers.sort((a, b) => (a.maxContext ?? Infinity) - (b.maxContext ?? Infinity));
    if (!tiers.length) {
        const base = ratesOf(pricing);
        if (!base)
            return null;
        tiers.push({ maxContext: null, rates: base });
    }
    return { source: "command-code-catalog", tiers, catalogAt };
}
