import { getAiProviderKeyPool } from "../../../ai/api-keys.js";
import { credentialOf } from "../../../ai/key-credential.js";
import { opencodeGoCatalogModel } from "../../../ai/opencode-go.js";
import { opencodeGoMonthlyAllowances, opencodeGoWorstCostUsd } from "../../../ai/opencode-go-models.js";
import { loggerFor } from "../../../../../server/services.js";
import { GO_METER_IDS } from "../go-constants.js";
import { fetchGoStatus, GoConsoleError } from "./go-api.js";
async function roomOf(key, { model, inputTokens, outputTokens, recentUsd = 0, credential, signal }) {
    const denied = (state) => ({ state, keyName: key.name });
    const current = credentialOf(key);
    if (credential && credential !== current)
        return denied("changed");
    try {
        const raw = await opencodeGoCatalogModel(model, { apiKey: key.apiKey, signal });
        // A conta por último: é a leitura que precisa estar mais perto da chamada.
        const { product, useBalance, access } = await fetchGoStatus(key.apiKey, signal);
        if (useBalance === true)
            return denied("balance-on");
        const worstUsd = opencodeGoWorstCostUsd(raw, inputTokens, outputTokens);
        if (useBalance !== false || !raw || worstUsd === null || Date.parse(access.endsAt) <= Date.now())
            return denied("unknown");
        const spentUsd = worstUsd + recentUsd;
        const allowanceUsd = opencodeGoMonthlyAllowances([raw], product).get(model);
        if (spentUsd > 0 && !allowanceUsd)
            return denied("unknown");
        // Os medidores descontam o custo na proporção da cota mensal do modelo.
        const needed = spentUsd > 0 ? (spentUsd / allowanceUsd) * access.meters.month.limitMicroCents : 0;
        const fits = GO_METER_IDS.every((id) => access.meters[id].usedMicroCents + needed <= access.meters[id].limitMicroCents);
        return fits ? { state: "ok", apiKeyId: key.id, credential: current } : denied("no-room");
    }
    catch (error) {
        signal?.throwIfAborted();
        loggerFor({ feature: "opencode-quota", source: "opencode-go" }).warn({ keyId: key.id, status: error instanceof GoConsoleError ? error.status : null }, "[opencode-go] espaço na cota não confirmado");
        return denied("unknown");
    }
}
export async function checkOpencodeGoStep(request) {
    const pool = await getAiProviderKeyPool("ai_opencode_go");
    let result = { state: "unknown", keyName: null };
    for (const key of request.apiKeyId ? pool.filter(({ id }) => id === request.apiKeyId) : pool) {
        result = await roomOf(key, request);
        if (result.state === "ok")
            break;
    }
    return result;
}
