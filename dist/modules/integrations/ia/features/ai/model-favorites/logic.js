// src/integrations/ia/features/ai/model-favorites/logic.ts
function favoriteSetFor(favorites, provider) {
  if (!provider) return /* @__PURE__ */ new Set();
  return new Set(favorites.filter((item) => item.provider === provider).map((item) => item.model));
}

export { favoriteSetFor };
