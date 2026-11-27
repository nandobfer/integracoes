import { AiUsageLog } from './chunk-ILVJ7S3Z.js';
import { normalizeJevUsage, JEV_USAGE_UPDATED_EVENT } from './chunk-LR5AURSR.js';
import { dbConnect, recordAudit, AcaoAuditoria, systemActorId, publishAppEvent, loggerFor } from './chunk-2LBP6FIX.js';

// src/integrations/ia/ai/record-jev-usage.ts
async function recordJevUsage(input) {
  try {
    await dbConnect();
    const { usage, apiKeyId, ...context } = input;
    const metrics = normalizeJevUsage(usage);
    const log = await AiUsageLog.create({ ...context, provider: "jev", apiKeyId: apiKeyId ?? null, ...metrics });
    await recordAudit({
      userId: systemActorId(),
      entidade: "UsoIA",
      entidadeId: String(log._id),
      acao: AcaoAuditoria.CRIAR,
      depois: { provider: "jev", feature: input.feature, model: input.model, apiKeyId: apiKeyId ?? null, ...metrics }
    });
    await publishAppEvent(JEV_USAGE_UPDATED_EVENT, { provider: "jev" });
  } catch (error) {
    loggerFor({ module: "ai", provider: "jev" }).warn({ err: error }, "Falha ao registrar uso do JEV");
  }
}

export { recordJevUsage };
