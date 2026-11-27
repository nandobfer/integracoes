import { USAGE_KEY_PATTERN } from './chunk-BK6AW7DV.js';
import { isCustomAiProviderId } from './chunk-L4LATXDH.js';
import 'date-fns';
import { z } from 'zod';

var optionalDate = z.preprocess((value) => value === "" || value === null ? void 0 : value, z.iso.datetime({ offset: true, error: "Data inv\xE1lida" }).optional());
var optionalKey = z.preprocess(
  (value) => value === "" || value === null ? void 0 : value,
  z.string().regex(USAGE_KEY_PATTERN, "Chave de API inv\xE1lida").optional()
);
var usageQuerySchema = z.object({ from: optionalDate, to: optionalDate, apiKey: optionalKey }).refine(
  (query) => !query.from || !query.to || new Date(query.from) <= new Date(query.to),
  { message: "O in\xEDcio do per\xEDodo deve ser anterior ao fim", path: ["to"] }
);
var USAGE_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
function isUsageProviderId(value) {
  return USAGE_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}

export { isUsageProviderId, usageQuerySchema };
