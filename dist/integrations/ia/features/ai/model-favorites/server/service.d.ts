import type { ModelFavoriteDto, ModelFavoritesDto } from "../schemas";
export declare function listModelFavorites(userId: string): Promise<ModelFavoritesDto>;
/** Favorita o modelo; se já é favorito, nada muda (sem auditoria nem evento) e devolve a lista. */
export declare function addModelFavorite(favorite: ModelFavoriteDto, userId: string): Promise<ModelFavoritesDto>;
/** Remove o favorito; se não era favorito, nada muda (sem auditoria nem evento) e devolve a lista. */
export declare function removeModelFavorite(favorite: ModelFavoriteDto, userId: string): Promise<ModelFavoritesDto>;
