import { isAiSdkReasoningLevel } from './chunk-34WHWZB3.js';
import { COMMAND_CODE_API_URL } from './chunk-7WOC3CLC.js';

// src/integrations/ia/ai/command-code-models.ts
var COMMAND_CODE_APIS = ["chat-completions", "responses", "messages"];
var ENDPOINT_PATHS = {
  "chat-completions": "/chat/completions",
  responses: "/responses",
  messages: "/messages"
};
var finite = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
var text = (value) => typeof value === "string" && value.trim() ? value.trim() : null;
var strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : null;
function joinCommandCodeCatalog(routing, client) {
  const byId = /* @__PURE__ */ new Map();
  for (const item of client) if (typeof item?.id === "string") byId.set(item.id, item);
  const ids = /* @__PURE__ */ new Set();
  const result = [];
  const push = (id, route) => {
    if (ids.has(id)) return;
    ids.add(id);
    const info = byId.get(id);
    result.push({
      id,
      name: text(info?.display?.label) ?? text(route?.name) ?? text(info?.name),
      contextLength: finite(route?.context_length) ?? finite(info?.context_length),
      endpoints: strings(route?.supported_endpoints),
      group: text(info?.display?.group),
      inputModalities: strings(info?.inputModalities),
      reasoningEfforts: strings(info?.reasoningEfforts) ?? [],
      inputCost: finite(info?.pricing?.inputCost),
      outputCost: finite(info?.pricing?.outputCost),
      pricing: info?.pricing && typeof info.pricing === "object" ? info.pricing : null
    });
  };
  for (const item of routing) if (typeof item?.id === "string") push(item.id, item);
  for (const item of client) if (typeof item?.id === "string") push(item.id, void 0);
  return result;
}
function apisOf(raw) {
  if (raw?.endpoints) return COMMAND_CODE_APIS.filter((api) => raw.endpoints.includes(ENDPOINT_PATHS[api]));
  if (raw && /^claude-/i.test(raw.id)) return ["messages"];
  return ["chat-completions"];
}
function commandCodeRoute(raw) {
  return { api: apisOf(raw)[0] ?? "chat-completions", baseURL: COMMAND_CODE_API_URL };
}
function isUsableCommandCodeModel(raw) {
  return apisOf(raw).length > 0;
}
function toCommandCodeModel(raw) {
  return {
    id: raw.id,
    name: raw.name ?? raw.id,
    variants: [...new Set(raw.reasoningEfforts.filter(isAiSdkReasoningLevel))],
    group: raw.group,
    contextWindow: raw.contextLength,
    free: raw.inputCost === 0 && raw.outputCost === 0,
    inputModalities: raw.inputModalities ?? ["text"]
  };
}
function toCommandCodeModels(list) {
  return list.filter(isUsableCommandCodeModel).map(toCommandCodeModel).sort((a, b) => a.id.localeCompare(b.id));
}

export { COMMAND_CODE_APIS, commandCodeRoute, isUsableCommandCodeModel, joinCommandCodeCatalog, toCommandCodeModel, toCommandCodeModels };
