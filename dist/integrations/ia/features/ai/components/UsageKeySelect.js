"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { KeyRound } from "lucide-react";
import { FilterGroup } from "../../../../../react/list/FilterGroup.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../react/ui/select.js";
/** Período + chave lado a lado nos painéis de consumo com chaveiro. */
export const USAGE_FILTERS_GRID = "grid gap-3 md:grid-cols-2";
/** Seletor do filtro "Chave de API" dos painéis de consumo (fundo do card, como os demais filtros). */
export function UsageKeySelect({ value, options, onChange }) {
    return (_jsx(FilterGroup, { label: "Chave de API", children: _jsxs(Select, { value: value, onValueChange: onChange, children: [_jsxs(SelectTrigger, { className: "h-10 bg-transparent", "aria-label": "Chave de API", children: [_jsx(KeyRound, { className: "mr-2 h-4 w-4 text-primary opacity-50", "aria-hidden": true }), _jsx(SelectValue, {})] }), _jsx(SelectContent, { children: options.map((option) => (_jsx(SelectItem, { value: option.value, children: option.label }, option.value))) })] }) }));
}
