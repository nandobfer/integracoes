import { z } from "zod";
import { MODEL_FAVORITE_ID_MAX, MODEL_FAVORITE_PROVIDERS } from "./constants.js";
import { isCustomAiProviderId } from "../../../ai/providers.js";
/**
 * Favorito = provedor + id do modelo, em campos separados: o mesmo id pode existir em provedores
 * diferentes (`gemini-2.5-flash` direto x `google/gemini-2.5-flash` no OpenCode) e os ids do OpenCode
 * têm `/` e `:`, então não há separador seguro para uma chave única em texto.
 */
export const modelFavoriteSchema = z.object({
    provider: z.custom((value) => typeof value === "string" && (MODEL_FAVORITE_PROVIDERS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor inválido" }),
    model: z.string().trim().min(1, "Informe o modelo").max(MODEL_FAVORITE_ID_MAX, `Até ${MODEL_FAVORITE_ID_MAX} caracteres`),
});
