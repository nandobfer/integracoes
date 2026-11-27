import type { ModelFavoriteDto } from "./schemas";
/** Ids dos modelos favoritos de um provedor (favorito de outro provedor com o mesmo id não conta). */
export declare function favoriteSetFor(favorites: readonly ModelFavoriteDto[], provider: string | null | undefined): ReadonlySet<string>;
