import { providerKeyMatch } from './chunk-5SFCKGEN.js';
import './chunk-MEXIKKO3.js';
import './chunk-BK6AW7DV.js';
import './chunk-AQ5TDHGU.js';
import { aiConsumptionOriginLabel } from './chunk-KLBU2D5H.js';
import './chunk-L4LATXDH.js';
import { dbConnect } from './chunk-NH4MSVIR.js';
import './chunk-LY27AQUQ.js';
import './chunk-W2OY6UOL.js';
import { Schema, models, model } from 'mongoose';

var AiUsageLogSchema = new Schema(
  {
    feature: { type: String, required: true, index: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    subject: { type: String, default: null },
    ok: { type: Boolean, required: true },
    error: { type: String, default: null },
    inputTokens: { type: Number, default: null },
    outputTokens: { type: Number, default: null },
    totalTokens: { type: Number, default: null },
    costUsd: { type: Number, default: null },
    usageSource: { type: String, enum: ["api", "historical-allocation", null], default: null },
    inputPricePerMillionUsd: { type: Number, default: null },
    reconciliationBatch: { type: String, default: null },
    reconciledAt: { type: Date, default: null },
    durationMs: { type: Number, required: true },
    apiKeyId: { type: String, default: null },
    createdAt: { type: Date, default: () => /* @__PURE__ */ new Date(), expires: 60 * 60 * 24 * 90 }
  },
  { collection: "ai_usage_logs", versionKey: false }
);
AiUsageLogSchema.index({ provider: 1, createdAt: -1 });
AiUsageLogSchema.index({ provider: 1, apiKeyId: 1, createdAt: -1 });
if (process.env.NODE_ENV === "development") {
  delete models.AiUsageLog;
}
var AiUsageLog = models.AiUsageLog || model("AiUsageLog", AiUsageLogSchema);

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
