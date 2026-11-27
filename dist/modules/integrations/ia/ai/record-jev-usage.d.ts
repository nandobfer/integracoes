interface JevUsageContext {
    feature: string;
    subject: string | null;
}
interface JevUsageRecord extends JevUsageContext {
    model: string;
    ok: boolean;
    error: string | null;
    durationMs: number;
    usage?: {
        input_tokens?: number;
        output_tokens?: number;
    };
    /** Chave de API usada (OPE-155); `null` quando a chamada falhou antes de resolver a chave. */
    apiKeyId?: string | null;
}
/** Uma linha por requisição, antes do processamento de negócio. Falhas de telemetria não quebram IA. */
declare function recordJevUsage(input: JevUsageRecord): Promise<void>;

export { type JevUsageContext, recordJevUsage };
