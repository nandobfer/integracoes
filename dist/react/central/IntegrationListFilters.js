"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { FilterGroup } from "../list/FilterGroup.js";
import { ListFilters } from "../list/ListFilters.js";
import { useTargetProps } from "../provider.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.js";
import { INTEGRATION_CONFIG_OPTIONS, INTEGRATION_ORIGIN_OPTIONS, INTEGRATION_STATUS_OPTIONS, } from "./integration-filters.js";
function FilterSelect({ label, value, options, onChange }) {
    return (_jsx(FilterGroup, { label: label, className: "min-w-[180px] flex-1", children: _jsxs(Select, { value: value, onValueChange: (next) => onChange(next), children: [_jsx(SelectTrigger, { "aria-label": label, children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: options.map((option) => (_jsx(SelectItem, { value: option.value, children: option.label }, option.value))) })] }) }));
}
/** Filtros da lista de integrações: busca, origem, situação da conexão e configuração. */
export function IntegrationListFilters({ filters, setFilters, onClear, total }) {
    const targetProps = useTargetProps("integrations.filters");
    return (_jsxs(ListFilters, { total: total, targetProps: targetProps, search: { value: filters.busca, onChange: (busca) => setFilters((current) => ({ ...current, busca })), placeholder: "Buscar por nome ou descrição" }, onClear: onClear, children: [_jsx(FilterSelect, { label: "Origem", value: filters.origem, options: INTEGRATION_ORIGIN_OPTIONS, onChange: (origem) => setFilters((current) => ({ ...current, origem })) }), _jsx(FilterSelect, { label: "Situa\u00E7\u00E3o", value: filters.situacao, options: INTEGRATION_STATUS_OPTIONS, onChange: (situacao) => setFilters((current) => ({ ...current, situacao })) }), _jsx(FilterSelect, { label: "Configura\u00E7\u00E3o", value: filters.config, options: INTEGRATION_CONFIG_OPTIONS, onChange: (config) => setFilters((current) => ({ ...current, config })) })] }));
}
