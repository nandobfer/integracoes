import { getAiProviderKeyPool, type AiProviderKey } from "../../../ai/api-keys"
import { credentialOf } from "../../../ai/key-credential"
import { opencodeGoCatalogModel } from "../../../ai/opencode-go"
import { opencodeGoMonthlyAllowances, opencodeGoWorstCostUsd } from "../../../ai/opencode-go-models"
import { loggerFor } from "../../../../../server/services"
import { GO_METER_IDS } from "../go-constants"
import { fetchGoStatus, GoConsoleError } from "./go-api"

/**
 * Espaço da próxima chamada na cota do OpenCode Go (OPE-277), para quem não pode gastar além da assinatura. Lê a conta da
 * própria chave na hora, sem cópia em memória, e só libera com "Use balance" desligado e o pior caso da chamada dentro do que
 * resta nas três janelas: assim a chamada cabe na cota mesmo que a opção mude logo depois da leitura.
 */

export interface GoStepRequest {
    model: string
    /** Teto de tokens de entrada e de saída da chamada. */
    inputTokens: number
    outputTokens: number
    /** Gasto recente que o medidor ainda pode não mostrar; entra na conta. */
    recentUsd?: number
    /** Confere só esta chave; sem ela, a primeira em uso que tiver espaço. */
    apiKeyId?: string | null
    /** Credencial da conferência anterior: com o segredo trocado, mesmo no mesmo `apiKeyId`, a chamada é negada. */
    credential?: string | null
    signal?: AbortSignal
}

/** `credential` identifica o segredo conferido, sem revelá-lo: passe os dois a `prepareModel`, para a chamada usar a mesma conta. */
export type GoStepRoom = { state: "ok"; apiKeyId: string; credential: string } | { state: "balance-on" | "no-room" | "changed" | "unknown"; keyName: string | null }

async function roomOf(key: AiProviderKey, { model, inputTokens, outputTokens, recentUsd = 0, credential, signal }: GoStepRequest): Promise<GoStepRoom> {
    const denied = (state: "balance-on" | "no-room" | "changed" | "unknown"): GoStepRoom => ({ state, keyName: key.name })
    const current = credentialOf(key)
    if (credential && credential !== current) return denied("changed")
    try {
        const raw = await opencodeGoCatalogModel(model, { apiKey: key.apiKey, signal })
        // A conta por último: é a leitura que precisa estar mais perto da chamada.
        const { product, useBalance, access } = await fetchGoStatus(key.apiKey, signal)
        if (useBalance === true) return denied("balance-on")
        const worstUsd = opencodeGoWorstCostUsd(raw, inputTokens, outputTokens)
        if (useBalance !== false || !raw || worstUsd === null || Date.parse(access.endsAt) <= Date.now()) return denied("unknown")
        const spentUsd = worstUsd + recentUsd
        const allowanceUsd = opencodeGoMonthlyAllowances([raw], product).get(model)
        if (spentUsd > 0 && !allowanceUsd) return denied("unknown")
        // Os medidores descontam o custo na proporção da cota mensal do modelo.
        const needed = spentUsd > 0 ? (spentUsd / allowanceUsd!) * access.meters.month.limitMicroCents : 0
        const fits = GO_METER_IDS.every((id) => access.meters[id].usedMicroCents + needed <= access.meters[id].limitMicroCents)
        return fits ? { state: "ok", apiKeyId: key.id, credential: current } : denied("no-room")
    } catch (error) {
        signal?.throwIfAborted()
        loggerFor({ feature: "opencode-quota", source: "opencode-go" }).warn({ keyId: key.id, status: error instanceof GoConsoleError ? error.status : null }, "[opencode-go] espaço na cota não confirmado")
        return denied("unknown")
    }
}

export async function checkOpencodeGoStep(request: GoStepRequest): Promise<GoStepRoom> {
    const pool = await getAiProviderKeyPool("ai_opencode_go")
    let result: GoStepRoom = { state: "unknown", keyName: null }
    for (const key of request.apiKeyId ? pool.filter(({ id }) => id === request.apiKeyId) : pool) {
        result = await roomOf(key, request)
        if (result.state === "ok") break
    }
    return result
}
