import * as zod_v4_core from 'zod/v4/core';
import * as zod from 'zod';
import { UsageQuery, ProviderUsageSummary, usageRangeQuery } from './provider-usage.js';
export { USAGE_PROVIDER_IDS, formatTokens, formatTokensCompact, formatUsd, isUsageProviderId, usageQuerySchema } from './provider-usage.js';
export { AI_CONSUMPTION_ORIGIN_LABELS, aiConsumptionOriginLabel } from '../../config.js';

declare const opencodeUsageQuerySchema: zod.ZodObject<{
    from: zod.ZodPreprocess<zod.ZodOptional<zod.ZodISODateTime>, unknown>;
    to: zod.ZodPreprocess<zod.ZodOptional<zod.ZodISODateTime>, unknown>;
    apiKey: zod.ZodPreprocess<zod.ZodOptional<zod.ZodString>, unknown>;
}, zod_v4_core.$strip>;
type OpencodeUsageQuery = UsageQuery;
declare const opencodeUsageRangeQuery: typeof usageRangeQuery;
/**
 * Consumo do OpenCode por origem (feature, refinamento ou mesa). Mesma forma do painel dos
 * provedores diretos (`rows` com `key`), para o card compartilhado ler um contrato só.
 */
type OpencodeUsageSummary = ProviderUsageSummary;

export { type OpencodeUsageQuery, type OpencodeUsageSummary, opencodeUsageQuerySchema, opencodeUsageRangeQuery, usageRangeQuery };
