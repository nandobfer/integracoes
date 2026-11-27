// src/integrations/ia/ai/providers.ts
var AI_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
var AI_TEXT_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
var AI_CUSTOM_PROVIDER_PREFIX = "custom-";
var AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_";
var AI_CUSTOM_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
function isCustomAiProviderId(value) {
  return value.startsWith(AI_CUSTOM_PROVIDER_PREFIX) && AI_CUSTOM_SLUG_PATTERN.test(value.slice(AI_CUSTOM_PROVIDER_PREFIX.length));
}
var customAiProviderId = (slug) => `${AI_CUSTOM_PROVIDER_PREFIX}${slug}`;
var customAiIntegrationId = (slug) => `${AI_CUSTOM_INTEGRATION_PREFIX}${slug}`;
var customSlugOf = (id) => id.slice(AI_CUSTOM_PROVIDER_PREFIX.length);
function customSlugOfIntegration(integrationId) {
  if (!integrationId.startsWith(AI_CUSTOM_INTEGRATION_PREFIX)) return null;
  const slug = integrationId.slice(AI_CUSTOM_INTEGRATION_PREFIX.length);
  return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : null;
}
var AI_PROVIDERS = [
  { id: "opencode", integrationId: "ai_opencode", name: "OpenCode", supportsTextGeneration: true, supportsSampling: false, supportsAgent: true, variantLabel: "Variante" },
  { id: "gemini", integrationId: "ai_gemini", name: "Gemini", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio (thinking)" },
  { id: "anthropic", integrationId: "ai_anthropic", name: "Anthropic", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio" },
  { id: "openai", integrationId: "ai_openai", name: "OpenAI", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  { id: "deepseek", integrationId: "ai_deepseek", name: "DeepSeek", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio" },
  // Só inferência pela API do Go (assinatura OpenCode Go): não abre sessão no host nem roda agente.
  { id: "opencode-go", integrationId: "ai_opencode_go", name: "OpenCode Go", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  // Provider API do Command Code (OPE-190): só inferência por API, sem sessão no host nem agente.
  { id: "command-code", integrationId: "ai_command_code", name: "Command Code", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  { id: "jev", integrationId: "ai_jev", name: "JEV", supportsTextGeneration: false, supportsSampling: false, supportsAgent: false, variantLabel: "Variante" }
];
var knownCustomNames = /* @__PURE__ */ new Map();
function setKnownCustomAiProviders(list) {
  knownCustomNames.clear();
  for (const item of list) knownCustomNames.set(item.slug, item.name);
}
function knownCustomAiProviders() {
  return [...knownCustomNames.keys()].map((slug) => customProviderDef(customAiProviderId(slug)));
}
function customProviderDef(id) {
  const slug = customSlugOf(id);
  return {
    id,
    integrationId: customAiIntegrationId(slug),
    name: knownCustomNames.get(slug) ?? slug,
    supportsTextGeneration: true,
    supportsSampling: true,
    supportsAgent: false,
    variantLabel: "Esfor\xE7o de racioc\xEDnio"
  };
}
function getAiProvider(id) {
  if (isCustomAiProviderId(id)) return customProviderDef(id);
  return AI_PROVIDERS.find((provider) => provider.id === id);
}
function listAiProviders() {
  return [...AI_PROVIDERS, ...knownCustomAiProviders()];
}
function isAiProviderId(value) {
  return AI_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
function isAiTextProviderId(value) {
  return AI_TEXT_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
function aiProviderOfIntegration(integrationId) {
  const slug = customSlugOfIntegration(integrationId);
  if (slug) return customProviderDef(customAiProviderId(slug));
  return AI_PROVIDERS.find((provider) => provider.integrationId === integrationId);
}
var GEMINI_THINKING_LEVELS = ["low", "medium", "high"];
var AI_REASONING_LEVELS = ["low", "medium", "high"];
function isAiReasoningLevel(value) {
  return AI_REASONING_LEVELS.includes(value);
}

export { AI_CUSTOM_INTEGRATION_PREFIX, AI_CUSTOM_PROVIDER_PREFIX, AI_CUSTOM_SLUG_PATTERN, AI_PROVIDERS, AI_PROVIDER_IDS, AI_REASONING_LEVELS, AI_TEXT_PROVIDER_IDS, GEMINI_THINKING_LEVELS, aiProviderOfIntegration, customAiIntegrationId, customAiProviderId, customSlugOf, customSlugOfIntegration, getAiProvider, isAiProviderId, isAiReasoningLevel, isAiTextProviderId, isCustomAiProviderId, knownCustomAiProviders, listAiProviders, setKnownCustomAiProviders };
