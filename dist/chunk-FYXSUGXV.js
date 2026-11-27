import { AI_PROVIDER_IDS, AI_TEXT_PROVIDER_IDS } from './chunk-JUPN2MWD.js';
import { z } from 'zod';

var customProviderIdSchema = z.string().regex(/^custom-[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/, "Provedor de IA inv\xE1lido");
var aiProviderIdSchema = z.union([z.enum(AI_PROVIDER_IDS), customProviderIdSchema]);
var aiTextProviderIdSchema = z.union([z.enum(AI_TEXT_PROVIDER_IDS), customProviderIdSchema]);
function aiProviderIdIn(allowed) {
  return z.union([z.enum(allowed), customProviderIdSchema]);
}

export { aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema };
