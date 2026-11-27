import { dbConnect } from "../../../server/services.js";
import { AiConsumption } from "../models/AiConsumption.js";
import { loggerFor } from "../../../server/services.js";
import { publishAppEvent } from "../../../server/services.js";
import { AI_CONSUMPTION_UPDATED_EVENT } from "./consumption-events.js";
/**
 * Registro do **consumo de IA prospectivo** (painel de consumo dos provedores). Uma linha por etapa/
 * geração, identificada por `dedupKey` — reenvios e reconexões não contam duas vezes. Nunca lança:
 * falha de telemetria não pode interromper a geração do agente.
 */
export { AI_CONSUMPTION_UPDATED_EVENT } from "./consumption-events.js";
export async function recordAiConsumption(input) {
    try {
        await dbConnect();
        const result = await AiConsumption.updateOne({ dedupKey: input.dedupKey }, {
            $setOnInsert: {
                provider: input.provider,
                origin: input.origin,
                subject: input.subject ?? null,
                model: input.model,
                inputTokens: input.inputTokens,
                outputTokens: input.outputTokens,
                totalTokens: input.totalTokens,
                costUsd: input.costUsd,
                apiKeyId: input.apiKeyId ?? null,
                billing: input.billing ?? null,
                ...(input.tokenDetails ? { tokenDetails: input.tokenDetails } : {}),
                ...(input.listCost ? { listCost: input.listCost } : {}),
                createdAt: new Date(),
            },
        }, { upsert: true });
        if (result.upsertedCount > 0) {
            await publishAppEvent(AI_CONSUMPTION_UPDATED_EVENT, { provider: input.provider, origin: input.origin });
        }
    }
    catch (error) {
        loggerFor({ module: "ai", feature: "consumption" }).warn({ err: error }, "Falha ao registrar consumo de IA");
    }
}
