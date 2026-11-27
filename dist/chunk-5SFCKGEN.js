import { usageKeyMatch } from './chunk-BK6AW7DV.js';
import { AiConsumption } from './chunk-AQ5TDHGU.js';
import { aiConsumptionOriginLabel } from './chunk-KLBU2D5H.js';
import { isAiProviderId, getAiProvider } from './chunk-L4LATXDH.js';
import { dbConnect } from './chunk-NH4MSVIR.js';
import { loadStoredIntegration } from './chunk-LY27AQUQ.js';

// src/integrations/ia/features/ai/server/provider-usage.ts
async function providerKeyMatch(provider, apiKey) {
  if (!apiKey || !isAiProviderId(provider)) return {};
  const stored = await loadStoredIntegration(getAiProvider(provider).integrationId);
  return usageKeyMatch(apiKey, (stored?.apiKeys ?? []).map((key) => key.id));
}
var missing = (field) => ({ $eq: [{ $ifNull: [`$${field}`, null] }, null] });
var countMissing = (field) => ({ $sum: { $cond: [missing(field), 1, 0] } });
var metric = (sum, missingCount, requests) => requests > 0 && missingCount === requests ? null : sum;
function sumOrNull(values) {
  const known = values.filter((value) => value !== null);
  return known.length === 0 ? null : known.reduce((total, value) => total + value, 0);
}
async function getProviderUsage(provider, query) {
  await dbConnect();
  const filter = {
    provider,
    ...await providerKeyMatch(provider, query.apiKey),
    ...query.from || query.to ? {
      createdAt: {
        ...query.from ? { $gte: new Date(query.from) } : {},
        ...query.to ? { $lte: new Date(query.to) } : {}
      }
    } : {}
  };
  const [rows, first] = await Promise.all([
    AiConsumption.aggregate([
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
          missingCost: countMissing("costUsd")
        }
      },
      { $sort: { costUsd: -1, requests: -1 } }
    ]),
    AiConsumption.findOne({ provider }).sort({ createdAt: 1 }).select({ createdAt: 1 }).lean()
  ]);
  const resources = rows.map((row) => ({
    key: row._id,
    label: aiConsumptionOriginLabel(row._id),
    requests: row.requests,
    inputTokens: metric(row.inputTokens, row.missingInput, row.requests),
    outputTokens: metric(row.outputTokens, row.missingOutput, row.requests),
    totalTokens: metric(row.totalTokens, row.missingTotal, row.requests),
    costUsd: metric(row.costUsd, row.missingCost, row.requests)
  }));
  return {
    rows: resources,
    total: {
      requests: resources.reduce((sum, row) => sum + row.requests, 0),
      inputTokens: sumOrNull(resources.map((row) => row.inputTokens)),
      outputTokens: sumOrNull(resources.map((row) => row.outputTokens)),
      totalTokens: sumOrNull(resources.map((row) => row.totalTokens)),
      costUsd: sumOrNull(resources.map((row) => row.costUsd))
    },
    coverageFrom: first ? new Date(first.createdAt).toISOString() : null,
    missingInputRequests: rows.reduce((sum, row) => sum + row.missingInput, 0),
    missingOutputRequests: rows.reduce((sum, row) => sum + row.missingOutput, 0),
    missingTokenRequests: rows.reduce((sum, row) => sum + row.missingTotal, 0),
    missingCostRequests: rows.reduce((sum, row) => sum + row.missingCost, 0)
  };
}

export { getProviderUsage, providerKeyMatch };
