"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useMemo } from "react";
import { useAiModelFavorites } from "../../hooks/useAiModelFavorites.js";
import { favoriteSetFor } from "../../model-favorites/logic.js";
import { ModelFavoriteButton } from "./ModelFavoriteButton.js";
/**
 * Props do `SearchPicker` de modelos ligadas aos favoritos: estrela em cada opção e favoritos do
 * provedor no topo. Sem provedor (ex.: campo esperando a escolha do provedor), devolve vazio.
 * Compartilhado por `ModelPickerField` e `ModelSearchPicker`.
 */
export function useModelFavoritePicker(provider) {
    const { favorites, setFavorite } = useAiModelFavorites();
    const set = useMemo(() => favoriteSetFor(favorites, provider), [favorites, provider]);
    const pinFirst = useCallback((item) => set.has(item.id), [set]);
    const renderItemAction = useCallback((item) => {
        if (!provider)
            return null;
        const favorite = set.has(item.id);
        return _jsx(ModelFavoriteButton, { favorite: favorite, onToggle: () => setFavorite({ provider, model: item.id, favorite: !favorite }) });
    }, [provider, set, setFavorite]);
    return useMemo(() => (provider ? { pinFirst, renderItemAction } : {}), [provider, pinFirst, renderItemAction]);
}
