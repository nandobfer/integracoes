"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "../ui/button.js";
import { Search } from "../ui/search.js";
import { FilterCard } from "./FilterCard.js";
import { FilterGroup } from "./FilterGroup.js";
export const SEARCH_DEBOUNCE_MS = 500;
/**
 * Filtros das listas: cartão "Filtros" com `FilterGroup`s em linha. A busca ocupa o espaço disponível (`flex-[2]`), os
 * filtros da página dividem o resto (`flex-1`) e o botão Limpar fecha a linha. As linhas sempre quebram: o filtro que
 * não cabe desce para a linha de baixo; no celular, um filtro por linha. O estado vive na URL (`useUrlFilters`) na
 * página que o usa.
 */
export function ListFilters({ total, search, onClear, children, secondary, extra, targetProps }) {
    const [localSearch, setLocalSearch] = useState(search?.value ?? "");
    const externalSearch = search?.value ?? "";
    const onSearchChange = search?.onChange;
    // Acompanha mudanças externas (ex.: voltar no navegador, Limpar).
    const [lastExternal, setLastExternal] = useState(externalSearch);
    if (lastExternal !== externalSearch) {
        setLastExternal(externalSearch);
        setLocalSearch(externalSearch);
    }
    useEffect(() => {
        if (!onSearchChange || localSearch === externalSearch)
            return;
        const timer = setTimeout(() => onSearchChange(localSearch), SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [localSearch, externalSearch, onSearchChange]);
    return (_jsxs(FilterCard, { total: total, targetProps: targetProps, children: [_jsxs("div", { className: "flex w-full flex-wrap items-end gap-3", children: [search && (_jsx(FilterGroup, { label: search.label ?? "Busca", className: search.className ?? "min-w-[200px] flex-[2]", children: _jsx(Search, { label: search.label ?? "Busca", placeholder: search.placeholder, value: localSearch, onValueChange: setLocalSearch }) })), children, _jsx("div", { className: "shrink-0 max-md:ml-auto", children: _jsxs(Button, { variant: "outline", "aria-label": "Limpar filtros", onClick: () => {
                                setLocalSearch("");
                                onClear();
                            }, children: [_jsx(X, { "aria-hidden": true }), "Limpar"] }) })] }), secondary && _jsx("div", { className: "flex w-full flex-wrap items-end gap-3", children: secondary }), extra] }));
}
