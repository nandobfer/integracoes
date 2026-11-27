import { AI_PROVIDER_IDS, isCustomAiProviderId, AI_TEXT_PROVIDER_IDS } from './chunk-JUPN2MWD.js';
import { z } from 'zod';

var aiProviderIdSchema = z.custom((value) => typeof value === "string" && (AI_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
var aiTextProviderIdSchema = z.custom((value) => typeof value === "string" && (AI_TEXT_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
function aiProviderIdIn(allowed) {
  return z.custom((value) => typeof value === "string" && (allowed.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
}

export { aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema };
