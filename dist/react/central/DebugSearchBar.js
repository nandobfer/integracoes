"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { Input } from "../ui/input.js";
import { cn } from "../lib/utils.js";
import { IconAction } from "./IconAction.js";
/**
 * `true` quando o Esc veio do campo de busca com texto — esse Esc é da busca (limpar), e quem
 * escuta o Esc antes do React (ex.: Radix Dialog, em captura) deve ignorá-lo.
 */
export function isSearchEscape(event) {
    const target = event.target;
    return (typeof HTMLInputElement !== "undefined" &&
        target instanceof HTMLInputElement &&
        target.hasAttribute("data-debug-search") &&
        target.value.length > 0);
}
/** Texto do contador: "5/11", "0/0" ou "1000+" quando passa do limite de destaques. */
export function formatSearchCounter(results, highlightLimit) {
    if (!results)
        return "";
    if (results.count === 0)
        return "0/0";
    if (results.index < 0)
        return results.count >= highlightLimit ? `${highlightLimit}+` : `–/${results.count}`;
    return `${results.index + 1}/${results.count}`;
}
/**
 * Busca nos logs do terminal. Não filtra linhas: Enter procura a próxima ocorrência
 * (Shift+Enter, a anterior), rola até ela e destaca todas. Setas navegam; Esc limpa.
 * Sem diferenciar maiúsculas de minúsculas.
 */
export function DebugSearchBar({ onSearch, onClear, results, highlightLimit }) {
    const [term, setTerm] = useState("");
    const [searchedTerm, setSearchedTerm] = useState(null);
    const stale = searchedTerm !== null && term.trim() !== searchedTerm;
    const hasResults = !stale && (results?.count ?? 0) > 0;
    const notFound = !stale && searchedTerm !== null && results?.count === 0;
    const run = (direction) => {
        const text = term.trim();
        if (!text)
            return;
        setSearchedTerm(text);
        onSearch(text, direction);
    };
    const clear = () => {
        setTerm("");
        setSearchedTerm(null);
        onClear();
    };
    const onKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            run(event.shiftKey ? "previous" : "next");
        }
        else if (event.key === "Escape" && term) {
            // Com texto, o Esc só limpa a busca: não restaura o terminal nem fecha o modal.
            event.preventDefault();
            event.stopPropagation();
            clear();
        }
    };
    const counter = stale ? "" : formatSearchCounter(searchedTerm ? results : null, highlightLimit);
    return (_jsxs("div", { className: "flex items-center gap-1", role: "search", children: [_jsxs("div", { className: "relative min-w-0 flex-1", children: [_jsx(Search, { className: "pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { value: term, onChange: (event) => setTerm(event.target.value), onKeyDown: onKeyDown, placeholder: "Buscar nos logs...", "aria-label": "Buscar nos logs", "data-debug-search": "", className: cn("h-8 pl-8 text-sm", counter ? "pr-24" : term ? "pr-8" : undefined) }), _jsxs("div", { className: "absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1", children: [counter && (_jsxs("span", { className: cn("text-xs tabular-nums", notFound ? "text-destructive" : "text-muted-foreground"), "aria-live": "polite", "data-testid": "search-counter", children: [counter, notFound && _jsx("span", { className: "sr-only", children: " Nenhuma ocorr\u00EAncia" })] })), term && (_jsx("button", { type: "button", onClick: clear, "aria-label": "Limpar busca", className: "rounded p-0.5 text-muted-foreground hover:text-foreground", children: _jsx(X, { className: "h-3.5 w-3.5" }) }))] })] }), _jsx(IconAction, { label: "Ocorr\u00EAncia anterior (Shift+Enter)", icon: _jsx(ChevronUp, { className: "h-4 w-4" }), onClick: () => run("previous"), disabled: !hasResults }), _jsx(IconAction, { label: "Pr\u00F3xima ocorr\u00EAncia (Enter)", icon: _jsx(ChevronDown, { className: "h-4 w-4" }), onClick: () => run("next"), disabled: !hasResults })] }));
}
