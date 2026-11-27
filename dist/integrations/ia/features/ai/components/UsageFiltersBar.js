"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { FilterGroup } from "../../../../../react/list/FilterGroup.js";
import { PresetDateRangeFilter } from "../../../../../react/ui/preset-date-range-filter.js";
import { USAGE_FILTERS_GRID, UsageKeySelect } from "./UsageKeySelect.js";
/** Filtros dos painéis de consumo: período (padrão Último mês) e, com chaveiro, a chave de API — ambos na URL. */
export function UsageFiltersBar({ range, onRangeChange, keyFilter }) {
    return (_jsxs("div", { className: keyFilter ? USAGE_FILTERS_GRID : undefined, children: [_jsx(FilterGroup, { label: "Per\u00EDodo", children: _jsx(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => onRangeChange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }), keyFilter && _jsx(UsageKeySelect, { value: keyFilter.value, options: keyFilter.options, onChange: keyFilter.setValue })] }));
}
