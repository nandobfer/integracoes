import * as _tanstack_react_query from '@tanstack/react-query';
import { u as usageQuerySchema } from '../../../../../../provider-usage-BpU20hmy.js';
import 'zod';

type JevUsageQuery = ReturnType<typeof usageQuerySchema.parse>;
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

declare function useJevUsage(query: JevUsageQuery | null): _tanstack_react_query.UseQueryResult<JevUsageSummary, Error>;

export { useJevUsage };
