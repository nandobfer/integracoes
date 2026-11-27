/** Tarifa oficial TypeSafe: entrada US$ 0,042/MTok; saída gratuita. */
export declare const JEV_INPUT_PRICE_PER_MILLION_USD = 0.042;
export declare const JEV_USAGE_UPDATED_EVENT = "jev-usage-updated";
export interface JevUsage {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
    inputPricePerMillionUsd: number;
    usageSource: "api";
}
/** Ausência de métricas não significa consumo zero. Não arredonda o custo por chamada. */
export declare function normalizeJevUsage(usage?: {
    input_tokens?: unknown;
    output_tokens?: unknown;
} | null): JevUsage;
/** Rateio em tokens inteiros e nano-USD; ordem dos IDs deve estar congelada antes da escrita. */
export declare function allocateJevHistoricalUsage(ids: readonly string[], totalTokens: number, costNanoUsd: number): {
    id: string;
    totalTokens: number;
    costUsd: number;
    inputTokens: null;
    outputTokens: null;
    inputPricePerMillionUsd: null;
    usageSource: "historical-allocation";
}[];
