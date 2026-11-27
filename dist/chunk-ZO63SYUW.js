import { AiConsumption } from './chunk-72QF4BMD.js';
import { AI_CONSUMPTION_UPDATED_EVENT } from './chunk-5FL2B5HI.js';
import { dbConnect, publishAppEvent, loggerFor } from './chunk-2LBP6FIX.js';

// src/integrations/ia/ai/consumption.ts
async function recordAiConsumption(input) {
  try {
    await dbConnect();
    const result = await AiConsumption.updateOne(
      { dedupKey: input.dedupKey },
      {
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
          ...input.tokenDetails ? { tokenDetails: input.tokenDetails } : {},
          ...input.listCost ? { listCost: input.listCost } : {},
          createdAt: /* @__PURE__ */ new Date()
        }
      },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      await publishAppEvent(AI_CONSUMPTION_UPDATED_EVENT, { provider: input.provider, origin: input.origin });
    }
  } catch (error) {
    loggerFor({ module: "ai", feature: "consumption" }).warn({ err: error }, "Falha ao registrar consumo de IA");
  }
}

export { recordAiConsumption };
