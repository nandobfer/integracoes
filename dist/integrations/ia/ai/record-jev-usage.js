import { iaModels } from "../models/index.js";
import { dbConnect } from "../../../server/services.js";
import { AcaoAuditoria, recordAudit } from "../../../server/services.js";
import { loggerFor } from "../../../server/services.js";
import { publishAppEvent, systemActorId } from "../../../server/services.js";
import { JEV_USAGE_UPDATED_EVENT, normalizeJevUsage } from "./jev-usage.js";
/** Uma linha por requisição, antes do processamento de negócio. Falhas de telemetria não quebram IA. */
export async function recordJevUsage(input) {
    try {
        await dbConnect();
        const { usage, apiKeyId, ...context } = input;
        const metrics = normalizeJevUsage(usage);
        const log = await iaModels().AiUsageLog.create({ ...context, provider: "jev", apiKeyId: apiKeyId ?? null, ...metrics });
        await recordAudit({
            userId: systemActorId(),
            entidade: "UsoIA",
            entidadeId: String(log._id),
            acao: AcaoAuditoria.CRIAR,
            depois: { provider: "jev", feature: input.feature, model: input.model, apiKeyId: apiKeyId ?? null, ...metrics },
        });
        await publishAppEvent(JEV_USAGE_UPDATED_EVENT, { provider: "jev" });
    }
    catch (error) {
        loggerFor({ module: "ai", provider: "jev" }).warn({ err: error }, "Falha ao registrar uso do JEV");
    }
}
