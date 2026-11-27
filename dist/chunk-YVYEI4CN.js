import { AI_SDK_REASONING_LEVELS, isAiSdkReasoningLevel } from './chunk-34WHWZB3.js';
import { OPENCODE_GO_BASE_URL } from './chunk-7WOC3CLC.js';

// src/integrations/ia/ai/opencode-go-models.ts
var OPENCODE_GO_APIS = ["chat-completions", "responses", "messages", "generate-content"];
var OPENCODE_GO_API_BASES = {
  "chat-completions": `${OPENCODE_GO_BASE_URL}/openai/v1`,
  responses: `${OPENCODE_GO_BASE_URL}/openai/v1`,
  messages: `${OPENCODE_GO_BASE_URL}/anthropic/v1`,
  "generate-content": `${OPENCODE_GO_BASE_URL}/google/v1beta`
};
var OPENCODE_GO_REASONING_LEVELS = AI_SDK_REASONING_LEVELS;
function isOpencodeGoReasoningLevel(value) {
  return isAiSdkReasoningLevel(value);
}
function opencodeGoMonthlyAllowances(list, product) {
  const allowances = /* @__PURE__ */ new Map();
  for (const raw of list) {
    if (typeof raw?.id !== "string") continue;
    const value = raw.go?.monthly_usage?.[product];
    allowances.set(raw.id, typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
  }
  return allowances;
}
function opencodeGoRoute(raw) {
  const api = OPENCODE_GO_APIS.find((candidate) => raw?.api?.[candidate]) ?? "chat-completions";
  const declared = raw?.api?.[api]?.base_url?.replace(/\/+$/, "");
  const baseURL = declared && declared.startsWith(`${OPENCODE_GO_BASE_URL}/`) ? declared : OPENCODE_GO_API_BASES[api];
  return { api, baseURL };
}
function isUsableOpencodeGoModel(raw) {
  if (raw.type && raw.type !== "chat") return false;
  if (!raw.api) return true;
  return OPENCODE_GO_APIS.some((api) => raw.api?.[api]);
}
var price = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
function toOpencodeGoModel(raw) {
  const efforts = raw.capabilities?.reasoning?.supported === false ? [] : (raw.capabilities?.reasoning?.effort ?? []).filter(isOpencodeGoReasoningLevel);
  const input = price(raw.cost?.text?.input?.price);
  const output = price(raw.cost?.text?.output?.price);
  const group = raw.canonical_id?.includes("/") ? raw.canonical_id.split("/")[0] : null;
  return {
    id: raw.id,
    name: raw.name || raw.id,
    variants: [...new Set(efforts)],
    group,
    contextWindow: typeof raw.limit?.context === "number" ? raw.limit.context : null,
    free: /-free$/i.test(raw.id) || input === 0 && output === 0,
    inputModalities: raw.modalities?.input ?? ["text"]
  };
}
function toOpencodeGoModels(list) {
  return list.filter((raw) => typeof raw?.id === "string" && isUsableOpencodeGoModel(raw)).map(toOpencodeGoModel).sort((a, b) => a.id.localeCompare(b.id));
}

export { OPENCODE_GO_APIS, OPENCODE_GO_API_BASES, OPENCODE_GO_REASONING_LEVELS, isOpencodeGoReasoningLevel, isUsableOpencodeGoModel, opencodeGoMonthlyAllowances, opencodeGoRoute, toOpencodeGoModel, toOpencodeGoModels };
