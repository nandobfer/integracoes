import { isCustomAiProviderId } from './chunk-JUPN2MWD.js';
import { z } from 'zod';

var AI_API_KEY_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
function isAiApiKeyProviderId(value) {
  return AI_API_KEY_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
var AI_BILLING_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
function hasKeyBilling(provider) {
  return AI_BILLING_PROVIDER_IDS.includes(provider) || isCustomAiProviderId(provider);
}
var AI_API_KEY_NAME_MAX = 60;
var AI_API_KEY_SECRET_MAX = 4096;
var name = z.string().trim().min(1, "Informe um nome para a chave").max(AI_API_KEY_NAME_MAX, `Use no m\xE1ximo ${AI_API_KEY_NAME_MAX} caracteres`);
var secret = z.string().trim().min(1, "Cole o segredo da chave de API").max(AI_API_KEY_SECRET_MAX, "Segredo longo demais");
var createAiApiKeySchema = z.object({ name, secret });
var renameAiApiKeySchema = z.object({ name });
var replaceAiApiKeySecretSchema = z.object({ secret });
var updateAiApiKeySchema = z.object({ name: name.optional(), secret: secret.optional() }).refine((input) => input.name !== void 0 || input.secret !== void 0, { message: "Informe o nome ou o novo segredo" });
var aiApiKeySelectionSchema = z.object({ selected: z.boolean({ error: "Informe se a chave fica em uso" }) });
var AI_PROVIDER_KEYS_UPDATED_EVENT = "ai-provider-keys-updated";

export { AI_API_KEY_NAME_MAX, AI_API_KEY_PROVIDER_IDS, AI_API_KEY_SECRET_MAX, AI_BILLING_PROVIDER_IDS, AI_PROVIDER_KEYS_UPDATED_EVENT, aiApiKeySelectionSchema, createAiApiKeySchema, hasKeyBilling, isAiApiKeyProviderId, renameAiApiKeySchema, replaceAiApiKeySecretSchema, updateAiApiKeySchema };
