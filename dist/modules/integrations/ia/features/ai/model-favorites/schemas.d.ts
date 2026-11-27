import { z } from 'zod';
import { MODEL_FAVORITE_PROVIDERS } from './constants.js';

/**
 * Favorito = provedor + id do modelo, em campos separados: o mesmo id pode existir em provedores
 * diferentes (`gemini-2.5-flash` direto x `google/gemini-2.5-flash` no OpenCode) e os ids do OpenCode
 * têm `/` e `:`, então não há separador seguro para uma chave única em texto.
 */
declare const modelFavoriteSchema: z.ZodObject<{
    provider: z.ZodCustom<ModelFavoriteProvider, ModelFavoriteProvider>;
    model: z.ZodString;
}, z.core.$strip>;
type ModelFavoriteInput = z.input<typeof modelFavoriteSchema>;
type ModelFavoriteProvider = (typeof MODEL_FAVORITE_PROVIDERS)[number] | `custom-${string}`;
interface ModelFavoriteDto {
    provider: string;
    model: string;
}
interface ModelFavoritesDto {
    favorites: ModelFavoriteDto[];
}

export { type ModelFavoriteDto, type ModelFavoriteInput, type ModelFavoriteProvider, type ModelFavoritesDto, modelFavoriteSchema };
