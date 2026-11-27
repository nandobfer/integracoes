"use client";
import {
  RealtimeIndicator
} from "./chunk-3ANPBNNJ.js";
import {
  DebugSearchBar
} from "./chunk-S32ALEK4.js";
import {
  IntegrationConsole,
  SEARCH_HIGHLIGHT_LIMIT
} from "./chunk-5UMYK4W7.js";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/DebugLogConsole.tsx
import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { formatLogLine } from "@nandobfer/integracoes/modules/core/log-format";
import { jsx, jsxs } from "react/jsx-runtime";
function useDebugTerminal(tag) {
  const consoleRef = useRef(null);
  const [searchResults, setSearchResults] = useState(null);
  const search = useCallback((term, direction) => {
    const found = consoleRef.current?.search(term, direction);
    if (found === false) setSearchResults({ index: -1, count: 0 });
  }, []);
  const clearSearch = useCallback(() => {
    consoleRef.current?.clearSearch();
    setSearchResults(null);
  }, []);
  const onLines = useCallback(
    (lines, reset) => {
      if (reset) consoleRef.current?.clear();
      consoleRef.current?.writeLines(lines.map((line) => formatLogLine(line, { tag: tag.toUpperCase() })));
    },
    [tag]
  );
  return { consoleRef, onLines, searchResults, setSearchResults, search, clearSearch };
}
function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized = false, onMaximizedChange, placeholder = "Aguardando eventos de debug..." }) {
  const { mode, loading, error, refresh } = logs;
  const { consoleRef, setSearchResults, search, clearSearch, searchResults } = terminal;
  return /* @__PURE__ */ jsxs("div", { className: cn("flex min-h-0 flex-col gap-3", className), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsx("div", { className: "min-w-0 truncate", children: title }),
      /* @__PURE__ */ jsxs("div", { className: "flex shrink-0 items-center gap-1.5", children: [
        /* @__PURE__ */ jsx(RealtimeIndicator, { mode }),
        extraActions,
        /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
          /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void refresh(), disabled: loading, "aria-label": "Atualizar", children: /* @__PURE__ */ jsx(RefreshCw, { className: cn("h-4 w-4", loading && "animate-spin") }) }) }),
          /* @__PURE__ */ jsx(TooltipContent, { children: "Atualizar" })
        ] }) }),
        onMaximizedChange && /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
          /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => onMaximizedChange(!maximized), "aria-label": maximized ? "Restaurar" : "Maximizar", "aria-pressed": maximized, children: maximized ? /* @__PURE__ */ jsx(Minimize2, { className: "h-4 w-4" }) : /* @__PURE__ */ jsx(Maximize2, { className: "h-4 w-4" }) }) }),
          /* @__PURE__ */ jsx(TooltipContent, { children: maximized ? "Restaurar" : "Maximizar" })
        ] }) }),
        actions
      ] })
    ] }),
    description && /* @__PURE__ */ jsx("div", { className: "-mt-1.5 text-sm text-muted-foreground", children: description }),
    /* @__PURE__ */ jsx(AnimatePresence, { children: error && /* @__PURE__ */ jsx(motion.p, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "text-xs text-destructive", children: error }) }),
    /* @__PURE__ */ jsx(DebugSearchBar, { onSearch: search, onClear: clearSearch, results: searchResults, highlightLimit: SEARCH_HIGHLIGHT_LIMIT }),
    /* @__PURE__ */ jsx(IntegrationConsole, { ref: consoleRef, className: cn("min-h-[320px] flex-1", consoleClassName), placeholder, onSearchResults: setSearchResults })
  ] });
}

export {
  useDebugTerminal,
  DebugLogConsole
};
