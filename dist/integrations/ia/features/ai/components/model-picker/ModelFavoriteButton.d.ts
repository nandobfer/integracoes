export declare const FAVORITE_MODEL_LABEL = "Favoritar modelo";
export declare const UNFAVORITE_MODEL_LABEL = "Remover dos favoritos";
/**
 * Estrela de favorito de uma opção de modelo. O clique do mouse não tira o foco da busca (↑/↓ seguem
 * funcionando); pelo teclado, Tab chega na estrela e Espaço/Enter alterna.
 */
export declare function ModelFavoriteButton({ favorite, onToggle }: {
    favorite: boolean;
    onToggle: () => void;
}): import("react").JSX.Element;
