"use client";
import {
  SearchPicker
} from "./chunk-ISLY5CGQ.js";
import {
  useModelFavoritePicker
} from "./chunk-LYRJCMBM.js";

// src/integrations/ia/features/ai/components/model-picker/ModelSearchPicker.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth = false, align }) {
  const favorites = useModelFavoritePicker("opencode");
  return /* @__PURE__ */ jsx(
    SearchPicker,
    {
      trigger,
      items: models.data ?? [],
      getKey: (item) => item.id,
      searchKeys: ["name", "id", "group"],
      renderItem: (item) => /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsx("span", { className: "block truncate font-medium", children: item.name }),
        /* @__PURE__ */ jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: item.id })
      ] }),
      ...favorites,
      onPick,
      loading: models.isLoading,
      disabled,
      matchTriggerWidth,
      align,
      contentClassName: matchTriggerWidth ? void 0 : "w-80",
      placeholder: "Buscar modelo",
      searchLabel: "Buscar modelo",
      listLabel: "Modelos",
      emptyText: "Nenhum modelo dispon\xEDvel",
      emptySearchText: "Nenhum modelo encontrado",
      footer
    }
  );
}

export {
  ModelSearchPicker
};
