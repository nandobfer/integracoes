"use client";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/IntegrationConsole.tsx
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { jsx } from "react/jsx-runtime";
var THEME = {
  background: "#0b1020",
  foreground: "#d6deeb",
  cursor: "#0b1020",
  selectionBackground: "#1d3b53",
  black: "#1b2233",
  red: "#ff6b6b",
  green: "#4ade80",
  yellow: "#facc15",
  blue: "#60a5fa",
  magenta: "#c084fc",
  cyan: "#22d3ee",
  white: "#e2e8f0",
  brightBlack: "#64748b"
};
var SEARCH_HIGHLIGHT_LIMIT = 1e3;
var SEARCH_OPTIONS = {
  caseSensitive: false,
  decorations: {
    matchBackground: "#854d0e",
    matchOverviewRuler: "#854d0e",
    activeMatchBackground: "#c2410c",
    activeMatchBorder: "#facc15",
    activeMatchColorOverviewRuler: "#facc15"
  }
};
var IntegrationConsole = forwardRef(
  function IntegrationConsole2({ className, placeholder, onSearchResults, scrollback = 5e3, ariaLabel = "Console da integra\xE7\xE3o" }, ref) {
    const containerRef = useRef(null);
    const termRef = useRef(null);
    const fitRef = useRef(null);
    const searchRef = useRef(null);
    const activeTerm = useRef(null);
    const pending = useRef([]);
    const hasContent = useRef(false);
    const onResultsRef = useRef(onSearchResults);
    useEffect(() => {
      onResultsRef.current = onSearchResults;
    });
    const refreshSearch = () => {
      const term = activeTerm.current;
      if (!term || !searchRef.current) return;
      searchRef.current.findNext(term, { ...SEARCH_OPTIONS, incremental: true });
    };
    const startContent = (term) => {
      if (hasContent.current) return;
      term.clear();
      term.write("\x1B[2K\r");
      hasContent.current = true;
    };
    useImperativeHandle(ref, () => ({
      writeLines(lines) {
        if (lines.length === 0) return;
        const term = termRef.current;
        if (!term) {
          pending.current.push(...lines.map((text) => ({ text, line: true })));
          return;
        }
        startContent(term);
        lines.forEach((line, i) => {
          if (i === lines.length - 1 && activeTerm.current) term.writeln(line, refreshSearch);
          else term.writeln(line);
        });
      },
      write(text) {
        if (!text) return;
        const term = termRef.current;
        if (!term) {
          pending.current.push({ text, line: false });
          return;
        }
        startContent(term);
        term.write(text, activeTerm.current ? refreshSearch : void 0);
      },
      clear() {
        pending.current = [];
        hasContent.current = false;
        searchRef.current?.clearDecorations();
        termRef.current?.clear();
        termRef.current?.write("\x1B[2K\r");
      },
      search(term, direction) {
        const addon = searchRef.current;
        const text = term.trim();
        if (!addon || !text) return false;
        activeTerm.current = text;
        return direction === "previous" ? addon.findPrevious(text, SEARCH_OPTIONS) : addon.findNext(text, SEARCH_OPTIONS);
      },
      clearSearch() {
        activeTerm.current = null;
        searchRef.current?.clearDecorations();
        termRef.current?.clearSelection();
        onResultsRef.current?.({ index: -1, count: 0 });
      }
    }));
    useEffect(() => {
      let disposed = false;
      let observer = null;
      void (async () => {
        const [{ Terminal }, { FitAddon }, { SearchAddon }] = await Promise.all([
          import("@xterm/xterm"),
          import("@xterm/addon-fit"),
          import("@xterm/addon-search"),
          import("@xterm/xterm/css/xterm.css")
        ]);
        if (disposed || !containerRef.current) return;
        const term = new Terminal({
          disableStdin: true,
          cursorBlink: false,
          cursorStyle: "bar",
          convertEol: true,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          fontSize: 12,
          lineHeight: 1.25,
          scrollback,
          theme: THEME,
          // Destaques da busca usam a API de decorações.
          allowProposedApi: true
        });
        const fit = new FitAddon();
        const search = new SearchAddon({ highlightLimit: SEARCH_HIGHLIGHT_LIMIT });
        term.loadAddon(fit);
        term.loadAddon(search);
        search.onDidChangeResults(
          ({ resultIndex, resultCount }) => onResultsRef.current?.({ index: resultIndex, count: resultCount })
        );
        term.open(containerRef.current);
        fit.fit();
        termRef.current = term;
        fitRef.current = fit;
        searchRef.current = search;
        if (pending.current.length > 0) {
          hasContent.current = true;
          for (const item of pending.current) {
            if (item.line) term.writeln(item.text);
            else term.write(item.text);
          }
          pending.current = [];
        } else if (placeholder) {
          term.write(`\x1B[90m${placeholder}\x1B[0m`);
        }
        observer = new ResizeObserver(() => {
          try {
            fitRef.current?.fit();
          } catch {
          }
        });
        observer.observe(containerRef.current);
      })();
      return () => {
        disposed = true;
        observer?.disconnect();
        termRef.current?.dispose();
        termRef.current = null;
        fitRef.current = null;
        searchRef.current = null;
      };
    }, []);
    return /* @__PURE__ */ jsx(
      "div",
      {
        className: cn("overflow-hidden rounded-lg border border-slate-800 bg-[#0b1020] p-2 shadow-inner", className),
        role: "log",
        "aria-live": "polite",
        "aria-label": ariaLabel,
        children: /* @__PURE__ */ jsx("div", { ref: containerRef, className: "h-full w-full" })
      }
    );
  }
);

export {
  SEARCH_HIGHLIGHT_LIMIT,
  SEARCH_OPTIONS,
  IntegrationConsole
};
