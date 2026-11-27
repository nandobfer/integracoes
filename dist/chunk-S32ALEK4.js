"use client";
import {
  IconAction
} from "./chunk-AALYDFFK.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/DebugSearchBar.tsx
import { useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function isSearchEscape(event) {
  const target = event.target;
  return typeof HTMLInputElement !== "undefined" && target instanceof HTMLInputElement && target.hasAttribute("data-debug-search") && target.value.length > 0;
}
function formatSearchCounter(results, highlightLimit) {
  if (!results) return "";
  if (results.count === 0) return "0/0";
  if (results.index < 0) return results.count >= highlightLimit ? `${highlightLimit}+` : `\u2013/${results.count}`;
  return `${results.index + 1}/${results.count}`;
}
function DebugSearchBar({ onSearch, onClear, results, highlightLimit }) {
  const [term, setTerm] = useState("");
  const [searchedTerm, setSearchedTerm] = useState(null);
  const stale = searchedTerm !== null && term.trim() !== searchedTerm;
  const hasResults = !stale && (results?.count ?? 0) > 0;
  const notFound = !stale && searchedTerm !== null && results?.count === 0;
  const run = (direction) => {
    const text = term.trim();
    if (!text) return;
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
    } else if (event.key === "Escape" && term) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
  };
  const counter = stale ? "" : formatSearchCounter(searchedTerm ? results : null, highlightLimit);
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", role: "search", children: [
    /* @__PURE__ */ jsxs("div", { className: "relative min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx(Search, { className: "pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
      /* @__PURE__ */ jsx(
        Input,
        {
          value: term,
          onChange: (event) => setTerm(event.target.value),
          onKeyDown,
          placeholder: "Buscar nos logs...",
          "aria-label": "Buscar nos logs",
          "data-debug-search": "",
          className: cn("h-8 pl-8 text-sm", counter ? "pr-24" : term ? "pr-8" : void 0)
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1", children: [
        counter && /* @__PURE__ */ jsxs(
          "span",
          {
            className: cn("text-xs tabular-nums", notFound ? "text-destructive" : "text-muted-foreground"),
            "aria-live": "polite",
            "data-testid": "search-counter",
            children: [
              counter,
              notFound && /* @__PURE__ */ jsx("span", { className: "sr-only", children: " Nenhuma ocorr\xEAncia" })
            ]
          }
        ),
        term && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: clear,
            "aria-label": "Limpar busca",
            className: "rounded p-0.5 text-muted-foreground hover:text-foreground",
            children: /* @__PURE__ */ jsx(X, { className: "h-3.5 w-3.5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      IconAction,
      {
        label: "Ocorr\xEAncia anterior (Shift+Enter)",
        icon: /* @__PURE__ */ jsx(ChevronUp, { className: "h-4 w-4" }),
        onClick: () => run("previous"),
        disabled: !hasResults
      }
    ),
    /* @__PURE__ */ jsx(
      IconAction,
      {
        label: "Pr\xF3xima ocorr\xEAncia (Enter)",
        icon: /* @__PURE__ */ jsx(ChevronDown, { className: "h-4 w-4" }),
        onClick: () => run("next"),
        disabled: !hasResults
      }
    )
  ] });
}

export {
  isSearchEscape,
  formatSearchCounter,
  DebugSearchBar
};
