/**
 * Consumo das chamadas de decisão (OPE-268) — SOMENTE servidor. O JEV continua em `ai_usage_logs` pelo
 * `recordJevUsage` (card do JEV); Gemini, OpenAI e Vercel AI Gateway entram no consumo do provedor
 * (`ai_consumption`), com a feature como origem, uma linha por chamada. Nunca lança.
 */
export interface DecisionUsageRecord {
    /** Identidade única da chamada (`decision:<uuid>`). */
    dedupKey: string;
    provider: string;
    feature: string;
    subject: string | null;
    model: string;
    inputTokens: number | null;
    outputTokens: number | null;
    costUsd: number | null;
    apiKeyId: string | null;
}
export declare function recordDecisionUsage(input: DecisionUsageRecord): Promise<void>;
