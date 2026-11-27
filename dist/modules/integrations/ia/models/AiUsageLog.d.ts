import { Model } from 'mongoose';

/**
 * `ai_usage_logs`: uma linha por geração (tokens, custo, duração, resultado), retida 90 dias.
 */
interface IAiUsageLog {
    feature: string;
    provider: string;
    model: string;
    /** Referência do que foi processado (ex.: id da tarefa). */
    subject: string | null;
    ok: boolean;
    error: string | null;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
    usageSource: "api" | "historical-allocation" | null;
    inputPricePerMillionUsd: number | null;
    reconciliationBatch: string | null;
    reconciledAt: Date | null;
    durationMs: number;
    /** Chave de API usada (OPE-155). Ausente/`null` = registro histórico, sem chave identificada. */
    apiKeyId?: string | null;
    createdAt: Date;
}
declare const AiUsageLog: Model<IAiUsageLog>;

export { AiUsageLog, type IAiUsageLog };
