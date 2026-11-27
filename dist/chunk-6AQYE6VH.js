"use client";
import {
  useIntegrationTestStream
} from "./chunk-V74DSAHH.js";
import {
  IntegrationConsole
} from "./chunk-5UMYK4W7.js";
import {
  dialogPanelMotion
} from "./chunk-LAUSURZI.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "./chunk-Y7LKQC6G.js";
import {
  useIntegrationName
} from "./chunk-G3VHPUDQ.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/central/IntegrationTestDialog.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { formatLogLine } from "@nandobfer/integracoes/modules/core/log-format";
import { jsx, jsxs } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsx(Dialog, { open: integrationId !== null, onOpenChange, children: /* @__PURE__ */ jsx(DialogContent, { className: "max-w-3xl overflow-hidden p-0", children: /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", children: integrationId && /* @__PURE__ */ jsx(TestPanel, { integrationId }, integrationId) }) }) });
}
function TestPanel({ integrationId }) {
  const name = useIntegrationName(integrationId);
  const def = { name };
  const consoleRef = useRef(null);
  const [result, setResult] = useState(null);
  const onEvent = useCallback(
    (event) => {
      consoleRef.current?.writeLines([formatTestEvent(integrationId, event, name)]);
      if (event.type === "result") setResult(event);
    },
    [integrationId, name]
  );
  const { state, start, cancel } = useIntegrationTestStream(integrationId, onEvent);
  const run = useCallback(() => {
    consoleRef.current?.clear();
    setResult(null);
    void start();
  }, [start]);
  useEffect(() => {
    const timer = setTimeout(run, 0);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, []);
  return /* @__PURE__ */ jsxs(motion.div, { ...dialogPanelMotion, className: "flex flex-col gap-4 p-6", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsxs(DialogTitle, { children: [
        "Testar conex\xE3o \u2014 ",
        def.name
      ] }),
      /* @__PURE__ */ jsx(DialogDescription, { children: "Cada etapa do teste aparece abaixo assim que acontece." })
    ] }),
    /* @__PURE__ */ jsx(IntegrationConsole, { ref: consoleRef, className: "h-[360px]", placeholder: "Iniciando teste..." }),
    /* @__PURE__ */ jsxs("div", { className: "flex min-h-10 items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: state === "running" ? /* @__PURE__ */ jsxs(
        motion.p,
        {
          initial: { opacity: 0, y: 4 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -4 },
          className: "flex items-center gap-2 text-sm text-muted-foreground",
          children: [
            /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin" }),
            " Testando conex\xE3o..."
          ]
        },
        "running"
      ) : result ? /* @__PURE__ */ jsxs(
        motion.p,
        {
          initial: { opacity: 0, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0 },
          transition: { type: "spring", stiffness: 300, damping: 22 },
          className: result.ok ? "flex items-center gap-2 text-sm font-medium text-emerald-600" : "flex items-center gap-2 text-sm font-medium text-destructive",
          children: [
            result.ok ? /* @__PURE__ */ jsx(CheckCircle2, { className: "h-4 w-4" }) : /* @__PURE__ */ jsx(XCircle, { className: "h-4 w-4" }),
            result.ok ? "Conex\xE3o OK" : "Falha na conex\xE3o",
            result.latencyMs > 0 && /* @__PURE__ */ jsxs("span", { className: "font-normal text-muted-foreground", children: [
              "\xB7 ",
              result.latencyMs,
              " ms"
            ] })
          ]
        },
        result.ok ? "ok" : "error"
      ) : /* @__PURE__ */ jsx("span", {}, "empty") }),
      /* @__PURE__ */ jsxs(Button, { variant: "outline", onClick: run, disabled: state === "running", children: [
        /* @__PURE__ */ jsx(RotateCcw, { className: "mr-2 h-4 w-4" }),
        "Testar novamente"
      ] })
    ] })
  ] });
}

export {
  formatTestEvent,
  IntegrationTestDialog
};
