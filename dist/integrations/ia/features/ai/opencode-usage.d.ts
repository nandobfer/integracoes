import type { ProviderUsageSummary, UsageQuery } from "./provider-usage";
import { usageRangeQuery } from "./provider-usage";
export { AI_CONSUMPTION_ORIGIN_LABELS, aiConsumptionOriginLabel, formatTokens, formatTokensCompact, formatUsd, isUsageProviderId, USAGE_PROVIDER_IDS, usageQuerySchema, usageRangeQuery, } from "./provider-usage";
export declare const opencodeUsageQuerySchema: import("zod").ZodObject<{
    from: import("zod").ZodPreprocess<import("zod").ZodOptional<import("zod").ZodISODateTime>, unknown>;
    to: import("zod").ZodPreprocess<import("zod").ZodOptional<import("zod").ZodISODateTime>, unknown>;
    apiKey: import("zod").ZodPreprocess<import("zod").ZodOptional<import("zod").ZodString>, unknown>;
}, import("zod/v4/core").$strip>;
export type OpencodeUsageQuery = UsageQuery;
export declare const opencodeUsageRangeQuery: typeof usageRangeQuery;
/**
 * Consumo do OpenCode por origem (feature, refinamento ou mesa). Mesma forma do painel dos
 * provedores diretos (`rows` com `key`), para o card compartilhado ler um contrato só.
 */
export type OpencodeUsageSummary = ProviderUsageSummary;
