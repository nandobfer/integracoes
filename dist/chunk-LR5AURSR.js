// src/integrations/ia/ai/jev-usage.ts
var JEV_INPUT_PRICE_PER_MILLION_USD = 0.042;
var JEV_USAGE_UPDATED_EVENT = "jev-usage-updated";
var tokensOrNull = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
function normalizeJevUsage(usage) {
  const inputTokens = tokensOrNull(usage?.input_tokens);
  const outputTokens = tokensOrNull(usage?.output_tokens);
  return {
    inputTokens,
    outputTokens,
    totalTokens: inputTokens !== null && outputTokens !== null ? inputTokens + outputTokens : null,
    costUsd: inputTokens !== null ? inputTokens * JEV_INPUT_PRICE_PER_MILLION_USD / 1e6 : null,
    inputPricePerMillionUsd: JEV_INPUT_PRICE_PER_MILLION_USD,
    usageSource: "api"
  };
}
function allocateJevHistoricalUsage(ids, totalTokens, costNanoUsd) {
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Informe IDs \xFAnicos para o rateio");
  if (![totalTokens, costNanoUsd].every((value) => Number.isSafeInteger(value) && value >= 0)) throw new Error("Totais inv\xE1lidos para o rateio");
  return ids.map((id, index) => ({
    id,
    totalTokens: Math.floor(totalTokens / ids.length) + (index < totalTokens % ids.length ? 1 : 0),
    costUsd: (Math.floor(costNanoUsd / ids.length) + (index < costNanoUsd % ids.length ? 1 : 0)) / 1e9,
    inputTokens: null,
    outputTokens: null,
    inputPricePerMillionUsd: null,
    usageSource: "historical-allocation"
  }));
}

export { JEV_INPUT_PRICE_PER_MILLION_USD, JEV_USAGE_UPDATED_EVENT, allocateJevHistoricalUsage, normalizeJevUsage };
