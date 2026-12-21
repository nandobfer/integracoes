import { recordAiConsumption } from "./consumption.js";
export async function recordDecisionUsage(input) {
    await recordAiConsumption({
        dedupKey: input.dedupKey,
        provider: input.provider,
        origin: input.feature,
        subject: input.subject,
        model: input.model,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
        totalTokens: input.inputTokens !== null && input.outputTokens !== null ? input.inputTokens + input.outputTokens : input.inputTokens,
        costUsd: input.costUsd,
        apiKeyId: input.apiKeyId,
    });
}
