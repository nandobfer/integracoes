// src/integrations/ia/ai/provider-cost.ts
var numberOrNull = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
function findOpencodeGoCost(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return null;
  const record = value;
  const opencode = record.opencode;
  if (opencode && typeof opencode === "object" && "billing_source" in opencode) {
    const meta = opencode;
    const cost = numberOrNull(record.cost);
    const allowance = numberOrNull(meta.allowance);
    const costUsd = cost === null && allowance === null ? null : (cost ?? 0) + (allowance ?? 0);
    return {
      costUsd,
      billing: { source: typeof meta.billing_source === "string" ? meta.billing_source : null, allowanceUsd: allowance, listCostUsd: numberOrNull(meta.list_cost) }
    };
  }
  for (const child of Array.isArray(value) ? value : Object.values(record)) {
    const found = findOpencodeGoCost(child, depth + 1);
    if (found) return found;
  }
  return null;
}
var addNullable = (a, b) => a === null && b === null ? null : (a ?? 0) + (b ?? 0);
function addStepCost(a, b) {
  if (!a) return b;
  if (!b) return a;
  const billing = a.billing || b.billing ? {
    source: b.billing?.source ?? a.billing?.source ?? null,
    allowanceUsd: addNullable(a.billing?.allowanceUsd ?? null, b.billing?.allowanceUsd ?? null),
    listCostUsd: addNullable(a.billing?.listCostUsd ?? null, b.billing?.listCostUsd ?? null)
  } : null;
  return { costUsd: addNullable(a.costUsd, b.costUsd), billing };
}
function opencodeSessionStepCost(providerMetadata) {
  const meta = providerMetadata?.opencode;
  const cost = numberOrNull(meta?.cost);
  return cost === null ? null : { costUsd: cost, billing: null };
}
function createOpencodeGoCostScanner(onCost) {
  let buffer = "";
  let full = "";
  let sse = false;
  const parse = (payload) => {
    try {
      const found = findOpencodeGoCost(JSON.parse(payload));
      if (found) onCost(found);
    } catch {
    }
  };
  const scanLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    sse = true;
    full = "";
    const payload = trimmed.slice(5).trim();
    if (payload && payload !== "[DONE]" && payload.includes("billing_source")) parse(payload);
  };
  return {
    push(text) {
      if (!sse && full.length < 5e6) full += text;
      buffer += text;
      let index = buffer.indexOf("\n");
      while (index >= 0) {
        scanLine(buffer.slice(0, index));
        buffer = buffer.slice(index + 1);
        index = buffer.indexOf("\n");
      }
    },
    end() {
      if (buffer.trim()) scanLine(buffer);
      if (!sse && full.includes("billing_source")) parse(full);
      buffer = "";
      full = "";
    }
  };
}

export { addStepCost, createOpencodeGoCostScanner, findOpencodeGoCost, opencodeSessionStepCost };
