import { iaModels } from "../../../models/index.js";
import { dbConnect } from "../../../../../server/services.js";
import { getAiProvider, isAiProviderId } from "../../../ai/providers.js";
import { loadStoredIntegration } from "../../../../../server/store.js";
import { usageKeyMatch } from "../usage-key-filter.js";
import { aiConsumptionOriginLabel, } from "../provider-usage.js";
/** Recorte por chave de API (OPE-155); "Chaves removidas" compara com as chaves atuais do provedor. */
export async function providerKeyMatch(provider, apiKey) {
    if (!apiKey || !isAiProviderId(provider))
        return {};
    const stored = await loadStoredIntegration(getAiProvider(provider).integrationId);
    return usageKeyMatch(apiKey, (stored?.apiKeys ?? []).map((key) => key.id));
}
const missing = (field) => ({ $eq: [{ $ifNull: [`$${field}`, null] }, null] });
const countMissing = (field) => ({ $sum: { $cond: [missing(field), 1, 0] } });
/** Métrica desconhecida quando todos os registros do recurso não a informam; senão a soma dos informados. */
const metric = (sum, missingCount, requests) => requests > 0 && missingCount === requests ? null : sum;
/** Soma entre recursos: `null` só quando nenhum deles tem o valor. */
function sumOrNull(values) {
    const known = values.filter((value) => value !== null);
    return known.length === 0 ? null : known.reduce((total, value) => total + value, 0);
}
/**
 * Consumo de um provedor por recurso (feature ou agente), restrito ao período. Usa apenas
 * `ai_consumption_logs` (medição prospectiva) — não soma os acumuladores legados, para não duplicar.
 * `coverageFrom` mostra desde quando há medição daquele provedor.
 */
export async function getProviderUsage(provider, query) {
    await dbConnect();
    const filter = {
        provider,
        ...(await providerKeyMatch(provider, query.apiKey)),
        ...(query.from || query.to
            ? {
                createdAt: {
                    ...(query.from ? { $gte: new Date(query.from) } : {}),
                    ...(query.to ? { $lte: new Date(query.to) } : {}),
                },
            }
            : {}),
    };
    const [rows, first] = await Promise.all([
        iaModels().AiConsumption.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$origin",
                    requests: { $sum: 1 },
                    inputTokens: { $sum: "$inputTokens" },
                    outputTokens: { $sum: "$outputTokens" },
                    totalTokens: { $sum: "$totalTokens" },
                    costUsd: { $sum: "$costUsd" },
                    missingInput: countMissing("inputTokens"),
                    missingOutput: countMissing("outputTokens"),
                    missingTotal: countMissing("totalTokens"),
                    missingCost: countMissing("costUsd"),
                },
            },
            { $sort: { costUsd: -1, requests: -1 } },
        ]),
        iaModels().AiConsumption.findOne({ provider }).sort({ createdAt: 1 }).select({ createdAt: 1 }).lean(),
    ]);
    const resources = rows.map((row) => ({
        key: row._id,
        label: aiConsumptionOriginLabel(row._id),
        requests: row.requests,
        inputTokens: metric(row.inputTokens, row.missingInput, row.requests),
        outputTokens: metric(row.outputTokens, row.missingOutput, row.requests),
        totalTokens: metric(row.totalTokens, row.missingTotal, row.requests),
        costUsd: metric(row.costUsd, row.missingCost, row.requests),
    }));
    return {
        rows: resources,
        total: {
            requests: resources.reduce((sum, row) => sum + row.requests, 0),
            inputTokens: sumOrNull(resources.map((row) => row.inputTokens)),
            outputTokens: sumOrNull(resources.map((row) => row.outputTokens)),
            totalTokens: sumOrNull(resources.map((row) => row.totalTokens)),
            costUsd: sumOrNull(resources.map((row) => row.costUsd)),
        },
        coverageFrom: first ? new Date(first.createdAt).toISOString() : null,
        missingInputRequests: rows.reduce((sum, row) => sum + row.missingInput, 0),
        missingOutputRequests: rows.reduce((sum, row) => sum + row.missingOutput, 0),
        missingTokenRequests: rows.reduce((sum, row) => sum + row.missingTotal, 0),
        missingCostRequests: rows.reduce((sum, row) => sum + row.missingCost, 0),
    };
}
