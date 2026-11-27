import { dbConnect } from "../../../server/services"
import { AiUsageLog } from "../models/AiUsageLog"
import { AcaoAuditoria, recordAudit } from "../../../server/services"
import { loggerFor } from "../../../server/services"
import { publishAppEvent, systemActorId } from "../../../server/services"
import { JEV_USAGE_UPDATED_EVENT, normalizeJevUsage } from "./jev-usage"

export interface JevUsageContext {
    feature: string
    subject: string | null
}

interface JevUsageRecord extends JevUsageContext {
    model: string
    ok: boolean
    error: string | null
    durationMs: number
    usage?: { input_tokens?: number; output_tokens?: number }
    /** Chave de API usada (OPE-155); `null` quando a chamada falhou antes de resolver a chave. */
    apiKeyId?: string | null
}

/** Uma linha por requisição, antes do processamento de negócio. Falhas de telemetria não quebram IA. */
export async function recordJevUsage(input: JevUsageRecord): Promise<void> {
    try {
        await dbConnect()
        const { usage, apiKeyId, ...context } = input
        const metrics = normalizeJevUsage(usage)
        const log = await AiUsageLog.create({ ...context, provider: "jev", apiKeyId: apiKeyId ?? null, ...metrics })
        await recordAudit({
            userId: systemActorId(),
            entidade: "UsoIA",
            entidadeId: String(log._id),
            acao: AcaoAuditoria.CRIAR,
            depois: { provider: "jev", feature: input.feature, model: input.model, apiKeyId: apiKeyId ?? null, ...metrics },
        })
        await publishAppEvent(JEV_USAGE_UPDATED_EVENT, { provider: "jev" })
    } catch (error) {
        loggerFor({ module: "ai", provider: "jev" }).warn({ err: error }, "Falha ao registrar uso do JEV")
    }
}
