import { z } from 'zod';

declare const usageQuerySchema: z.ZodObject<{
    from: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    to: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    apiKey: z.ZodPreprocess<z.ZodOptional<z.ZodString>, unknown>;
}, z.core.$strip>;
type UsageQuery = z.infer<typeof usageQuerySchema>;
/** Provedores diretos com aba Consumo (o OpenCode e o JEV têm rotas fixas). */
declare const USAGE_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
/** Os provedores customizados também têm o painel de consumo (custo pelo preço manual do modelo). */
type UsageProviderId = (typeof USAGE_PROVIDER_IDS)[number] | `custom-${string}`;
/** Uma linha do painel: consumo de um recurso (feature ou agente) no período. */
interface ProviderUsageRow {
    key: string;
    label: string;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
}
type ProviderUsageTotals = Omit<ProviderUsageRow, "key" | "label">;
interface ProviderUsageSummary {
    rows: ProviderUsageRow[];
    total: ProviderUsageTotals;
    /** Início da cobertura: instante do registro mais antigo do provedor, independente do período. */
    coverageFrom: string | null;
    /** Registros do período sem tokens de entrada (0 = medição completa da coluna). */
    missingInputRequests: number;
    /** Registros do período sem tokens de saída (0 = medição completa da coluna). */
    missingOutputRequests: number;
    /** Registros do período sem tokens totais (0 = medição completa). */
    missingTokenRequests: number;
    /** Registros do período sem custo (0 = medição completa). */
    missingCostRequests: number;
}

export { type ProviderUsageRow as P, type UsageProviderId as U, type UsageQuery as a, type ProviderUsageTotals as b, type ProviderUsageSummary as c, usageQuerySchema as u };
