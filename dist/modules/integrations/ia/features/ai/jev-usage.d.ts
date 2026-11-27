import * as zod_v4_core from 'zod/v4/core';
import * as zod from 'zod';
import { usageQuerySchema, usageRangeQuery } from './provider-usage.js';
export { formatUsd as formatJevCost } from './provider-usage.js';
import '../../config.js';

declare const jevUsageQuerySchema: zod.ZodObject<{
    from: zod.ZodPreprocess<zod.ZodOptional<zod.ZodISODateTime>, unknown>;
    to: zod.ZodPreprocess<zod.ZodOptional<zod.ZodISODateTime>, unknown>;
    apiKey: zod.ZodPreprocess<zod.ZodOptional<zod.ZodString>, unknown>;
}, zod_v4_core.$strip>;
type JevUsageQuery = ReturnType<typeof usageQuerySchema.parse>;
declare const jevUsageRangeQuery: typeof usageRangeQuery;
/** Consumo de uma feature de IA no período. Métricas ausentes ficam `null`. */
interface JevUsageFeatureRow {
    feature: string;
    label: string;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
}
interface JevUsageSummary {
    requests: number;
    failedRequests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
    reconstructedRequests: number;
    missingTokenRequests: number;
    missingCostRequests: number;
    /** Uma linha por recurso que consumiu o JEV no período, do maior custo para o menor. */
    features: JevUsageFeatureRow[];
}

export { type JevUsageFeatureRow, type JevUsageQuery, type JevUsageSummary, jevUsageQuerySchema, jevUsageRangeQuery };
