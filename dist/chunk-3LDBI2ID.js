import { AI_CUSTOM_SLUG_PATTERN, customAiProviderId, customAiIntegrationId } from './chunk-JUPN2MWD.js';
import { defineIntegration } from './chunk-MIQ6VNEW.js';
import { z } from 'zod';

var AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider";
var AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated";
var AI_CUSTOM_PROVIDER_AUDIT_ENTITY = "ProvedorIACustomizado";
var AI_CUSTOM_NAME_MAX = 60;
var AI_CUSTOM_MODELS_MAX = 100;
var price = z.number({ message: "Informe um n\xFAmero" }).min(0, "O pre\xE7o n\xE3o pode ser negativo").max(1e5, "Pre\xE7o alto demais").optional();
var aiCustomModelSchema = z.object({
  id: z.string().trim().min(1, "Informe o id do modelo").max(200, "Use no m\xE1ximo 200 caracteres"),
  label: z.string().trim().max(120, "Use no m\xE1ximo 120 caracteres").optional(),
  inputUsdPerM: price,
  outputUsdPerM: price
});
var baseUrl = z.string().trim().min(1, "Informe a URL base").refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, "Informe uma URL http(s) v\xE1lida (ex.: https://api.exemplo.com/v1)").transform((value) => value.replace(/\/+$/, ""));
var name = z.string().trim().min(1, "Informe um nome").max(AI_CUSTOM_NAME_MAX, `Use no m\xE1ximo ${AI_CUSTOM_NAME_MAX} caracteres`);
var manualModels = z.array(aiCustomModelSchema).max(AI_CUSTOM_MODELS_MAX, `No m\xE1ximo ${AI_CUSTOM_MODELS_MAX} modelos`).superRefine((models, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  models.forEach((model, index) => {
    if (seen.has(model.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: "Modelo repetido" });
    seen.add(model.id);
  });
});
var createAiCustomProviderSchema = z.object({ name, baseUrl, manualModels: manualModels.default([]) });
var updateAiCustomProviderSchema = z.object({ name: name.optional(), baseUrl: baseUrl.optional(), manualModels: manualModels.optional() });
function slugifyCustomProviderName(value) {
  const slug = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
  return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : "provedor";
}
function uniqueCustomSlug(base, taken) {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, 40 - suffix.length).replace(/-+$/g, "")}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}
function customProviderDefinition(provider) {
  return defineIntegration({
    id: customAiIntegrationId(provider.slug),
    kind: AI_CUSTOM_PROVIDER_KIND,
    name: provider.name,
    description: `Provedor OpenAI compatible em ${provider.baseUrl}`,
    defaultEnvironment: "externo",
    parent: "ai",
    path: `ia/${customAiProviderId(provider.slug)}`,
    streamsDebugOverPusher: true,
    publicFields: [],
    secretFields: [{ key: "apiKey", label: "API key", description: "Chave do provedor (Bearer); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal). Opcional para servidores sem autentica\xE7\xE3o", keyRing: true }]
  });
}
function customModelCostUsd(model, inputTokens, outputTokens) {
  if (!model || model.inputUsdPerM === void 0 && model.outputUsdPerM === void 0) return null;
  const input = (inputTokens ?? 0) * (model.inputUsdPerM ?? 0) / 1e6;
  const output = (outputTokens ?? 0) * (model.outputUsdPerM ?? 0) / 1e6;
  return input + output;
}

export { AI_CUSTOM_MODELS_MAX, AI_CUSTOM_NAME_MAX, AI_CUSTOM_PROVIDERS_UPDATED_EVENT, AI_CUSTOM_PROVIDER_AUDIT_ENTITY, AI_CUSTOM_PROVIDER_KIND, aiCustomModelSchema, createAiCustomProviderSchema, customModelCostUsd, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug, updateAiCustomProviderSchema };
