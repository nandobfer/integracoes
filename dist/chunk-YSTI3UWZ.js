"use client";
import {
  Button,
  INTEGRATIONS_QUERY_KEY,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  apiUrl,
  applyIntegrationHealth,
  clientRuntime,
  cn,
  formatLogLine,
  isRealtimeAvailable,
  useIntegrationName,
  usePortalContainer
} from "./chunk-CRBQ7IY3.js";
import {
  INTEGRATION_STATUS_EVENT,
  integrationDebugChannel
} from "./chunk-YPY36ZQM.js";

// src/react/hooks/useIntegrationStatusLive.ts
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
function useIntegrationStatusLive(ids) {
  const queryClient = useQueryClient();
  const key = [...ids].sort().join(",");
  useEffect(() => {
    if (!key || !isRealtimeAvailable()) return;
    const channels = key.split(",");
    const handler = (event) => {
      if (!event?.id) return;
      applyIntegrationHealth(queryClient, event.id, event.health ? { ...event.health, checking: event.checking } : { checking: event.checking });
    };
    const bound = channels.map((id) => {
      const name = integrationDebugChannel(id);
      const channel = clientRuntime().realtime.acquire(name);
      channel.bind(INTEGRATION_STATUS_EVENT, handler);
      return { name, channel };
    });
    return () => {
      for (const { name, channel } of bound) {
        channel.unbind(INTEGRATION_STATUS_EVENT, handler);
        clientRuntime().realtime.release(name);
      }
    };
  }, [key, queryClient]);
}

// src/react/hooks/useIntegrationTestStream.ts
import { useCallback, useEffect as useEffect2, useRef, useState } from "react";
import { useQueryClient as useQueryClient2 } from "@tanstack/react-query";
function parseNdjsonChunk(buffer) {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const events = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed));
    } catch {
    }
  }
  return { events, rest };
}
function useIntegrationTestStream(id, onEvent) {
  const [state, setState] = useState("idle");
  const controllerRef = useRef(null);
  const onEventRef = useRef(onEvent);
  useEffect2(() => {
    onEventRef.current = onEvent;
  });
  const queryClient = useQueryClient2();
  const start = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState("running");
    applyIntegrationHealth(queryClient, id, { checking: true });
    let final = "error";
    try {
      const res = await fetch(apiUrl(`/integrations/${id}/test`), { method: "POST", signal: controller.signal });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        onEventRef.current({
          type: "result",
          ok: false,
          latencyMs: 0,
          message: body.error ?? `N\xE3o foi poss\xEDvel iniciar o teste (HTTP ${res.status})`,
          ts: (/* @__PURE__ */ new Date()).toISOString()
        });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (; ; ) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseNdjsonChunk(buffer);
        buffer = parsed.rest;
        for (const event of parsed.events) {
          if (event.type === "result") {
            final = event.ok ? "ok" : "error";
            applyIntegrationHealth(queryClient, id, {
              status: event.ok ? "ok" : "error",
              latencyMs: event.latencyMs,
              message: event.message,
              checkedAt: event.ts,
              source: "manual",
              checking: false
            });
          }
          onEventRef.current(event);
        }
      }
    } catch (error) {
      if (error.name === "AbortError") {
        final = "idle";
        return;
      }
      onEventRef.current({
        type: "result",
        ok: false,
        latencyMs: 0,
        message: "Conex\xE3o com o servidor interrompida durante o teste",
        ts: (/* @__PURE__ */ new Date()).toISOString()
      });
    } finally {
      if (controllerRef.current === controller) {
        setState(final);
        controllerRef.current = null;
      }
      applyIntegrationHealth(queryClient, id, { checking: false });
      void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
    }
  }, [id, queryClient]);
  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState("idle");
  }, []);
  return { state, start, cancel };
}

// src/react/central/IntegrationConsole.tsx
import { forwardRef, useEffect as useEffect3, useImperativeHandle, useRef as useRef2 } from "react";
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
    const containerRef = useRef2(null);
    const termRef = useRef2(null);
    const fitRef = useRef2(null);
    const searchRef = useRef2(null);
    const activeTerm = useRef2(null);
    const pending = useRef2([]);
    const hasContent = useRef2(false);
    const onResultsRef = useRef2(onSearchResults);
    useEffect3(() => {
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
    useEffect3(() => {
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

// src/react/central/IntegrationTestDialog.tsx
import { useCallback as useCallback2, useEffect as useEffect4, useRef as useRef3, useState as useState2 } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";

// src/react/ui/dialog.tsx
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { jsx as jsx2, jsxs } from "react/jsx-runtime";
var Dialog = DialogPrimitive.Root;
var DialogPortal = DialogPrimitive.Portal;
var DialogClose = DialogPrimitive.Close;
var DialogOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx2(
  DialogPrimitive.Overlay,
  {
    ref,
    className: cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props
  }
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;
var DialogContent = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(DialogPortal, { container: usePortalContainer(), children: [
  /* @__PURE__ */ jsx2(DialogOverlay, {}),
  /* @__PURE__ */ jsxs(
    DialogPrimitive.Content,
    {
      ref,
      className: cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxs(DialogPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground", children: [
          /* @__PURE__ */ jsx2(X, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsx2("span", { className: "sr-only", children: "Close" })
        ] })
      ]
    }
  )
] }));
DialogContent.displayName = DialogPrimitive.Content.displayName;
var DialogHeader = ({
  className,
  ...props
}) => /* @__PURE__ */ jsx2(
  "div",
  {
    className: cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    ),
    ...props
  }
);
DialogHeader.displayName = "DialogHeader";
var DialogFooter = ({
  className,
  ...props
}) => /* @__PURE__ */ jsx2(
  "div",
  {
    className: cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    ),
    ...props
  }
);
DialogFooter.displayName = "DialogFooter";
var DialogTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx2(
  DialogPrimitive.Title,
  {
    ref,
    className: cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    ),
    ...props
  }
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;
var DialogDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx2(
  DialogPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

// src/react/motion/dialog-panel-motion.ts
var dialogPanelMotion = {
  initial: { opacity: 0, y: 10, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.98 },
  transition: { duration: 0.25 }
};

// src/react/central/IntegrationTestDialog.tsx
import { jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
function formatTestEvent(integrationId, event, name = integrationId) {
  const tag = name.toUpperCase();
  if (event.type === "log") {
    return formatLogLine({ integrationId, level: event.level, message: event.message, ts: event.ts }, { tag });
  }
  return formatLogLine(
    {
      integrationId,
      level: event.ok ? "success" : "error",
      message: event.ok ? `\u2714 ${event.message}` : `\u2716 ${event.message}`,
      ts: event.ts
    },
    { tag }
  );
}
function IntegrationTestDialog({ integrationId, onOpenChange }) {
  return /* @__PURE__ */ jsx3(Dialog, { open: integrationId !== null, onOpenChange, children: /* @__PURE__ */ jsx3(DialogContent, { className: "max-w-3xl overflow-hidden p-0", children: /* @__PURE__ */ jsx3(AnimatePresence, { mode: "wait", children: integrationId && /* @__PURE__ */ jsx3(TestPanel, { integrationId }, integrationId) }) }) });
}
function TestPanel({ integrationId }) {
  const name = useIntegrationName(integrationId);
  const def = { name };
  const consoleRef = useRef3(null);
  const [result, setResult] = useState2(null);
  const onEvent = useCallback2(
    (event) => {
      consoleRef.current?.writeLines([formatTestEvent(integrationId, event, name)]);
      if (event.type === "result") setResult(event);
    },
    [integrationId, name]
  );
  const { state, start, cancel } = useIntegrationTestStream(integrationId, onEvent);
  const run = useCallback2(() => {
    consoleRef.current?.clear();
    setResult(null);
    void start();
  }, [start]);
  useEffect4(() => {
    const timer = setTimeout(run, 0);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, []);
  return /* @__PURE__ */ jsxs2(motion.div, { ...dialogPanelMotion, className: "flex flex-col gap-4 p-6", children: [
    /* @__PURE__ */ jsxs2(DialogHeader, { children: [
      /* @__PURE__ */ jsxs2(DialogTitle, { children: [
        "Testar conex\xE3o \u2014 ",
        def.name
      ] }),
      /* @__PURE__ */ jsx3(DialogDescription, { children: "Cada etapa do teste aparece abaixo assim que acontece." })
    ] }),
    /* @__PURE__ */ jsx3(IntegrationConsole, { ref: consoleRef, className: "h-[360px]", placeholder: "Iniciando teste..." }),
    /* @__PURE__ */ jsxs2("div", { className: "flex min-h-10 items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsx3(AnimatePresence, { mode: "wait", initial: false, children: state === "running" ? /* @__PURE__ */ jsxs2(
        motion.p,
        {
          initial: { opacity: 0, y: 4 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -4 },
          className: "flex items-center gap-2 text-sm text-muted-foreground",
          children: [
            /* @__PURE__ */ jsx3(Loader2, { className: "h-4 w-4 animate-spin" }),
            " Testando conex\xE3o..."
          ]
        },
        "running"
      ) : result ? /* @__PURE__ */ jsxs2(
        motion.p,
        {
          initial: { opacity: 0, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0 },
          transition: { type: "spring", stiffness: 300, damping: 22 },
          className: result.ok ? "flex items-center gap-2 text-sm font-medium text-emerald-600" : "flex items-center gap-2 text-sm font-medium text-destructive",
          children: [
            result.ok ? /* @__PURE__ */ jsx3(CheckCircle2, { className: "h-4 w-4" }) : /* @__PURE__ */ jsx3(XCircle, { className: "h-4 w-4" }),
            result.ok ? "Conex\xE3o OK" : "Falha na conex\xE3o",
            result.latencyMs > 0 && /* @__PURE__ */ jsxs2("span", { className: "font-normal text-muted-foreground", children: [
              "\xB7 ",
              result.latencyMs,
              " ms"
            ] })
          ]
        },
        result.ok ? "ok" : "error"
      ) : /* @__PURE__ */ jsx3("span", {}, "empty") }),
      /* @__PURE__ */ jsxs2(Button, { variant: "outline", onClick: run, disabled: state === "running", children: [
        /* @__PURE__ */ jsx3(RotateCcw, { className: "mr-2 h-4 w-4" }),
        "Testar novamente"
      ] })
    ] })
  ] });
}

// src/react/ui/skeleton.tsx
import { jsx as jsx4 } from "react/jsx-runtime";
function Skeleton({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx4("div", { className: cn("animate-pulse rounded-md bg-muted", className), ...props });
}

// src/react/ui/badge.tsx
import { cva } from "class-variance-authority";
import { jsx as jsx5 } from "react/jsx-runtime";
var badgeVariants = cva("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", {
  variants: {
    variant: {
      default: "border-transparent bg-primary text-primary-foreground",
      secondary: "border-transparent bg-secondary text-secondary-foreground",
      destructive: "border-transparent bg-destructive text-destructive-foreground",
      outline: "text-foreground",
      success: "border-transparent bg-emerald-600 text-white",
      warning: "border-transparent bg-yellow-500 text-white",
      info: "border-transparent bg-primary text-primary-foreground"
    }
  },
  defaultVariants: {
    variant: "default"
  }
});
function Badge({ className, variant, ...props }) {
  return /* @__PURE__ */ jsx5("div", { className: cn(badgeVariants({ variant }), className), ...props });
}

// src/react/list/TableAction.tsx
import { Bug, Eye, Link2, Pencil, Plus, PlugZap, Trash2 } from "lucide-react";
import { jsx as jsx6, jsxs as jsxs3 } from "react/jsx-runtime";
var ACTION_CONFIG = {
  edit: {
    icon: Pencil,
    title: "Editar",
    className: "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15"
  },
  create: {
    icon: Plus,
    title: "Criar",
    className: "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15"
  },
  delete: {
    icon: Trash2,
    title: "Excluir",
    className: "text-destructive hover:text-destructive hover:bg-destructive/10"
  },
  visualize: {
    icon: Eye,
    title: "Visualizar",
    className: "text-blue-400 hover:text-blue-300 hover:bg-blue-500/15"
  },
  test: {
    icon: PlugZap,
    title: "Testar conex\xE3o",
    className: "text-sky-400 hover:text-sky-300 hover:bg-sky-500/15"
  },
  debug: {
    icon: Bug,
    title: "Debug",
    className: "text-amber-400 hover:text-amber-300 hover:bg-amber-500/15"
  },
  link: {
    icon: Link2,
    title: "Vincular",
    className: "text-violet-400 hover:text-violet-300 hover:bg-violet-500/15"
  }
};
function TableAction({ type, onClick, disabled = false, disabledReason, size = "default" }) {
  const { icon: Icon, title, className } = ACTION_CONFIG[type];
  const action = /* @__PURE__ */ jsx6(
    Button,
    {
      type: "button",
      variant: "ghost",
      size: "icon",
      onClick,
      disabled,
      title: disabledReason ?? title,
      "aria-label": title,
      className: cn(
        size === "sm" ? "h-7 w-7" : "h-9 w-9",
        "rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent",
        className
      ),
      children: /* @__PURE__ */ jsx6(Icon, { className: size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4" })
    }
  );
  if (!disabled || !disabledReason) return action;
  return /* @__PURE__ */ jsx6(TooltipProvider, { children: /* @__PURE__ */ jsxs3(Tooltip, { children: [
    /* @__PURE__ */ jsx6(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx6("span", { className: "inline-flex", tabIndex: 0, "aria-label": disabledReason, children: action }) }),
    /* @__PURE__ */ jsx6(TooltipContent, { children: /* @__PURE__ */ jsx6("p", { children: disabledReason }) })
  ] }) });
}

export {
  useIntegrationStatusLive,
  parseNdjsonChunk,
  useIntegrationTestStream,
  SEARCH_HIGHLIGHT_LIMIT,
  SEARCH_OPTIONS,
  IntegrationConsole,
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  dialogPanelMotion,
  formatTestEvent,
  IntegrationTestDialog,
  Skeleton,
  Badge,
  TableAction
};
