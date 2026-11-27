"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { SearchPicker } from "../../../../../../react/ui/search-picker.js";
import { useModelFavoritePicker } from "./useModelFavoritePicker.js";
/** Busca de modelos do OpenCode (configurações dos papéis e troca de modelo na mesa e no fork), com os favoritos no topo. */
export function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth = false, align }) {
    const favorites = useModelFavoritePicker("opencode");
    return (_jsx(SearchPicker, { trigger: trigger, items: models.data ?? [], getKey: (item) => item.id, searchKeys: ["name", "id", "group"], renderItem: (item) => (_jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate font-medium", children: item.name }), _jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: item.id })] })), ...favorites, onPick: onPick, loading: models.isLoading, disabled: disabled, matchTriggerWidth: matchTriggerWidth, align: align, contentClassName: matchTriggerWidth ? undefined : "w-80", placeholder: "Buscar modelo", searchLabel: "Buscar modelo", listLabel: "Modelos", emptyText: "Nenhum modelo dispon\u00EDvel", emptySearchText: "Nenhum modelo encontrado", footer: footer }));
}
