import { z } from "zod";
export declare const usageQuerySchema: z.ZodObject<{
    from: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    to: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    apiKey: z.ZodPreprocess<z.ZodOptional<z.ZodString>, unknown>;
}, z.core.$strip>;
export type UsageQuery = z.infer<typeof usageQuerySchema>;
/** Datas do calendário são locais; a API recebe instantes ISO, incluindo o dia final inteiro. */
export declare function usageRangeQuery(from: string, to: string): UsageQuery | null;
/** Junta o filtro de chave ao período (`all` não vai na query). */
export declare function withUsageKey(query: UsageQuery | null, apiKey: string): UsageQuery | null;
/** Provedores diretos com aba Consumo (o OpenCode e o JEV têm rotas fixas). */
export declare const USAGE_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"];
/** Os provedores customizados também têm o painel de consumo (custo pelo preço manual do modelo). */
export type UsageProviderId = (typeof USAGE_PROVIDER_IDS)[number] | `custom-${string}`;
export declare function isUsageProviderId(value: string): value is UsageProviderId;
/** Provedores desta rota que informam custo (a coluna Custo só aparece neles). */
export declare const USAGE_PROVIDERS_WITH_COST: readonly UsageProviderId[];
export declare function usageProviderReportsCost(value: string): boolean;
/** Uma linha do painel: consumo de um recurso (feature ou agente) no período. */
export interface ProviderUsageRow {
    key: string;
    label: string;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
}
export type ProviderUsageTotals = Omit<ProviderUsageRow, "key" | "label">;
export interface ProviderUsageSummary {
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
export { AI_CONSUMPTION_ORIGIN_LABELS, aiConsumptionOriginLabel } from "../../config";
/**
 * Tokens abreviados com até 3 casas decimais, sem zeros à direita (`1000` → `1k`,
 * `1234` → `1,234k`, `2500000` → `2,5M`). Abaixo de mil o número aparece inteiro.
 */
export declare function formatTokensCompact(value: number): string;
/** Número completo, para o `title` das células abreviadas. */
export declare const formatTokens: (value: number) => string;
export declare const formatUsd: (value: number) => string;
