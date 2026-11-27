// src/integrations/ia/ai/pricing/compute.ts
var PER = 1e6;
var finite = (value) => typeof value === "number" && Number.isFinite(value);
var nonNegative = (value) => finite(value) ? Math.max(0, value) : null;
var roundUsd = (value) => Math.round(value * 1e6) / 1e6;
function totalInputOf(tokens) {
  const input = nonNegative(tokens.input);
  if (input !== null) return input;
  const parts = [tokens.noCache, tokens.cacheRead, tokens.cacheWrite].map(nonNegative);
  return parts.every((part) => part === null) ? null : parts.reduce((sum, part) => sum + (part ?? 0), 0);
}
function tierFor(tiers, contextTokens) {
  if (!tiers.length) return null;
  const index = tiers.findIndex((tier) => tier.maxContext === null || contextTokens <= tier.maxContext);
  const found = index >= 0 ? index : tiers.length - 1;
  return { tier: tiers[found], index: found };
}
function missingCost(reason, source = null) {
  return { usd: null, source, price: null, estimated: false, missingReason: reason };
}
function listCostOf(tokens, price) {
  const input = totalInputOf(tokens);
  const output = nonNegative(tokens.output);
  if (input === null || output === null) return missingCost("O provedor n\xE3o informou os tokens do passo", price.source);
  const picked = tierFor(price.tiers, input);
  if (!picked) return missingCost("Pre\xE7o sem faixas", price.source);
  const { rates } = picked.tier;
  const cacheRead = nonNegative(tokens.cacheRead) ?? 0;
  const cacheWrite = nonNegative(tokens.cacheWrite) ?? 0;
  const noCache = nonNegative(tokens.noCache) ?? Math.max(0, input - cacheRead - cacheWrite);
  const usd = (noCache * rates.inputPerMTok + cacheRead * (rates.cacheReadPerMTok ?? rates.inputPerMTok) + cacheWrite * (rates.cacheWritePerMTok ?? rates.inputPerMTok) + output * rates.outputPerMTok) / PER;
  const label = price.label ?? (picked.index > 0 ? "long-context" : null);
  return {
    usd: roundUsd(usd),
    source: price.source,
    price: { inputPerMTok: rates.inputPerMTok, cacheReadPerMTok: rates.cacheReadPerMTok, cacheWritePerMTok: rates.cacheWritePerMTok, outputPerMTok: rates.outputPerMTok, tier: label, catalogAt: price.catalogAt },
    estimated: false,
    missingReason: null
  };
}
function reportedListCost(listCostUsd, source) {
  if (!finite(listCostUsd)) return missingCost("A resposta n\xE3o informou o custo de tabela", source);
  return { usd: roundUsd(Math.max(0, listCostUsd)), source, price: null, estimated: false, missingReason: null };
}

export { listCostOf, missingCost, reportedListCost, roundUsd, tierFor, totalInputOf };
