interface ModelFavoriteDto {
    provider: string;
    model: string;
}

type Toggle = ModelFavoriteDto & {
    favorite: boolean;
};
interface AiModelFavorites {
    favorites: readonly ModelFavoriteDto[];
    isFavorite: (provider: string, model: string) => boolean;
    /** Favorita (`favorite: true`) ou desfavorita o modelo (otimista; reverte com aviso se o servidor recusar). */
    setFavorite: (input: Toggle) => void;
}
/** Mantém o cache dos favoritos atualizado quando outra aba ou máquina muda a lista. */
declare function useAiModelFavoritesRealtime(): void;
/**
 * Modelos de IA favoritos, compartilhados por todas as buscas de modelo do app (fonte única: o
 * servidor). Favoritar num seletor reflete em todos os outros.
 */
declare function useAiModelFavorites(): AiModelFavorites;

export { type AiModelFavorites, useAiModelFavorites, useAiModelFavoritesRealtime };
