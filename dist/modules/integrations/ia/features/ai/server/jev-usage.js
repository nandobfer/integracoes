import { providerKeyMatch } from '../../../../../../chunk-PAYVUZT3.js';
import '../../../../../../chunk-NS5VQRS6.js';
import '../../../../../../chunk-22T3X5KR.js';
import '../../../../../../chunk-72QF4BMD.js';
import { AiUsageLog } from '../../../../../../chunk-ILVJ7S3Z.js';
import { aiConsumptionOriginLabel } from '../../../../../../chunk-YQHT55KH.js';
import '../../../../../../chunk-JUPN2MWD.js';
import { dbConnect } from '../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../chunk-WN4Q32RQ.js';
import '../../../../../../chunk-2TOXMUPB.js';

// src/integrations/ia/features/ai/server/jev-usage.ts
var missing = (field) => ({ $eq: [{ $ifNull: [`$${field}`, null] }, null] });
var countMissing = (field) => ({ $sum: { $cond: [missing(field), 1, 0] } });
var metric = (sum, missingCount, requests) => requests > 0 && missingCount === requests ? null : sum;
function featureLabel(feature) {
  return feature === "unknown" ? "N\xE3o identificado" : aiConsumptionOriginLabel(feature);
}
async function getJevUsage(query) {
  await dbConnect();
  const filter = {
    provider: "jev",
    ...await providerKeyMatch("jev", query.apiKey),
    ...query.from || query.to ? { createdAt: {
      ...query.from ? { $gte: new Date(query.from) } : {},
      ...query.to ? { $lte: new Date(query.to) } : {}
    } } : {}
  };
  const [result] = await AiUsageLog.aggregate([
    { $match: filter },
    { $facet: {
      summary: [
        { $group: {
          _id: null,
          requests: { $sum: 1 },
          failedRequests: { $sum: { $cond: [{ $eq: ["$ok", false] }, 1, 0] } },
          inputTokens: { $sum: "$inputTokens" },
          outputTokens: { $sum: "$outputTokens" },
          totalTokens: { $sum: "$totalTokens" },
          costUsd: { $sum: "$costUsd" },
          reconstructedRequests: { $sum: { $cond: [{ $eq: ["$usageSource", "historical-allocation"] }, 1, 0] } },
          missingInput: countMissing("inputTokens"),
          missingOutput: countMissing("outputTokens"),
          missingTokenRequests: countMissing("totalTokens"),
          missingCostRequests: countMissing("costUsd")
        } }
      ],
      features: [
        { $group: {
          _id: "$feature",
          requests: { $sum: 1 },
          inputTokens: { $sum: "$inputTokens" },
          outputTokens: { $sum: "$outputTokens" },
          totalTokens: { $sum: "$totalTokens" },
          costUsd: { $sum: "$costUsd" },
          missingInput: countMissing("inputTokens"),
          missingOutput: countMissing("outputTokens"),
          missingTotal: countMissing("totalTokens"),
          missingCost: countMissing("costUsd")
        } },
        { $sort: { costUsd: -1, requests: -1 } }
      ]
    } }
  ]);
  const summary = result?.summary[0];
  const features = (result?.features ?? []).map((row) => {
    const feature = row._id ?? "unknown";
    return {
      feature,
      label: featureLabel(feature),
      requests: row.requests,
      inputTokens: metric(row.inputTokens, row.missingInput, row.requests),
      outputTokens: metric(row.outputTokens, row.missingOutput, row.requests),
      totalTokens: metric(row.totalTokens, row.missingTotal, row.requests),
      costUsd: metric(row.costUsd, row.missingCost, row.requests)
    };
  });
  return {
    requests: summary?.requests ?? 0,
    failedRequests: summary?.failedRequests ?? 0,
    inputTokens: !summary ? 0 : summary.missingInput === summary.requests ? null : summary.inputTokens,
    outputTokens: !summary ? 0 : summary.missingOutput === summary.requests ? null : summary.outputTokens,
    totalTokens: !summary ? 0 : summary.missingTokenRequests === summary.requests ? null : summary.totalTokens,
    costUsd: !summary ? 0 : summary.missingCostRequests === summary.requests ? null : summary.costUsd,
    reconstructedRequests: summary?.reconstructedRequests ?? 0,
    missingTokenRequests: summary?.missingTokenRequests ?? 0,
    missingCostRequests: summary?.missingCostRequests ?? 0,
    features
  };
}

export { getJevUsage };
