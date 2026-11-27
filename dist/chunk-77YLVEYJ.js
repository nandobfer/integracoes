import { MODEL_FAVORITE_ID_MAX, MODEL_FAVORITE_PROVIDERS } from './chunk-EMXGAK6G.js';
import { isCustomAiProviderId } from './chunk-JUPN2MWD.js';
import { z } from 'zod';

var modelFavoriteSchema = z.object({
  provider: z.custom((value) => typeof value === "string" && (MODEL_FAVORITE_PROVIDERS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor inv\xE1lido" }),
  model: z.string().trim().min(1, "Informe o modelo").max(MODEL_FAVORITE_ID_MAX, `At\xE9 ${MODEL_FAVORITE_ID_MAX} caracteres`)
});

export { modelFavoriteSchema };
