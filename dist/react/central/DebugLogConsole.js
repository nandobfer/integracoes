"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { Button } from "../ui/button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
import { formatLogLine } from "../../core/log-format.js";
import { DebugSearchBar } from "./DebugSearchBar.js";
import { IntegrationConsole, SEARCH_HIGHLIGHT_LIMIT } from "./IntegrationConsole.js";
import { RealtimeIndicator } from "./RealtimeIndicator.js";
/** Estado do terminal: escreve as linhas com o rótulo da fonte e controla a busca. */
export function useDebugTerminal(tag) {
    const consoleRef = useRef(null);
    const [searchResults, setSearchResults] = useState(null);
    const search = useCallback((term, direction) => {
        const found = consoleRef.current?.search(term, direction);
        // Sem ocorrência o addon pode não emitir evento: garante o "0/0".
        if (found === false)
            setSearchResults({ index: -1, count: 0 });
    }, []);
    const clearSearch = useCallback(() => {
        consoleRef.current?.clearSearch();
        setSearchResults(null);
    }, []);
    const onLines = useCallback((lines, reset) => {
        if (reset)
            consoleRef.current?.clear();
        consoleRef.current?.writeLines(lines.map((line) => formatLogLine(line, { tag: tag.toUpperCase() })));
    }, [tag]);
    return { consoleRef, onLines, searchResults, setSearchResults, search, clearSearch };
}
export function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized = false, onMaximizedChange, placeholder = "Aguardando eventos de debug..." }) {
    const { mode, loading, error, refresh } = logs;
    const { consoleRef, setSearchResults, search, clearSearch, searchResults } = terminal;
    return (_jsxs("div", { className: cn("flex min-h-0 flex-col gap-3", className), children: [_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx("div", { className: "min-w-0 truncate", children: title }), _jsxs("div", { className: "flex shrink-0 items-center gap-1.5", children: [_jsx(RealtimeIndicator, { mode: mode }), extraActions, _jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void refresh(), disabled: loading, "aria-label": "Atualizar", children: _jsx(RefreshCw, { className: cn("h-4 w-4", loading && "animate-spin") }) }) }), _jsx(TooltipContent, { children: "Atualizar" })] }) }), onMaximizedChange && (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => onMaximizedChange(!maximized), "aria-label": maximized ? "Restaurar" : "Maximizar", "aria-pressed": maximized, children: maximized ? _jsx(Minimize2, { className: "h-4 w-4" }) : _jsx(Maximize2, { className: "h-4 w-4" }) }) }), _jsx(TooltipContent, { children: maximized ? "Restaurar" : "Maximizar" })] }) })), actions] })] }), description && _jsx("div", { className: "-mt-1.5 text-sm text-muted-foreground", children: description }), _jsx(AnimatePresence, { children: error && (_jsx(motion.p, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "text-xs text-destructive", children: error })) }), _jsx(DebugSearchBar, { onSearch: search, onClear: clearSearch, results: searchResults, highlightLimit: SEARCH_HIGHLIGHT_LIMIT }), _jsx(IntegrationConsole, { ref: consoleRef, className: cn("min-h-[320px] flex-1", consoleClassName), placeholder: placeholder, onSearchResults: setSearchResults })] }));
}
