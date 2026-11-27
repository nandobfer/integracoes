import { ModelFavoriteDto } from './schemas.js';
import 'zod';
import './constants.js';

/** Ids dos modelos favoritos de um provedor (favorito de outro provedor com o mesmo id não conta). */
declare function favoriteSetFor(favorites: readonly ModelFavoriteDto[], provider: string | null | undefined): ReadonlySet<string>;

export { favoriteSetFor };
