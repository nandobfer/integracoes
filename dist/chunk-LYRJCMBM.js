"use client";
import {
  useAiModelFavorites
} from "./chunk-SPGW53DD.js";
import {
  ModelFavoriteButton
} from "./chunk-HID2LPT4.js";

// src/integrations/ia/features/ai/components/model-picker/useModelFavoritePicker.tsx
import { useCallback, useMemo } from "react";
import { favoriteSetFor } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/model-favorites/logic";
import { jsx } from "react/jsx-runtime";
function useModelFavoritePicker(provider) {
  const { favorites, setFavorite } = useAiModelFavorites();
  const set = useMemo(() => favoriteSetFor(favorites, provider), [favorites, provider]);
  const pinFirst = useCallback((item) => set.has(item.id), [set]);
  const renderItemAction = useCallback(
    (item) => {
      if (!provider) return null;
      const favorite = set.has(item.id);
      return /* @__PURE__ */ jsx(ModelFavoriteButton, { favorite, onToggle: () => setFavorite({ provider, model: item.id, favorite: !favorite }) });
    },
    [provider, set, setFavorite]
  );
  return useMemo(() => provider ? { pinFirst, renderItemAction } : {}, [provider, pinFirst, renderItemAction]);
}

export {
  useModelFavoritePicker
};
