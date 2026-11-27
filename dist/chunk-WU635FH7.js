"use client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/IntegrationBadges.tsx
import { motion } from "framer-motion";
import { INTEGRATION_ENVIRONMENT_LABELS } from "@nandobfer/integracoes/modules/index";
import { formatLogTimestamp } from "@nandobfer/integracoes/modules/core/log-format";
import { jsx, jsxs } from "react/jsx-runtime";
var STATUS_STYLE = {
  ok: { dot: "bg-emerald-500", ring: "bg-emerald-500/40", label: "Conectado" },
  warn: { dot: "bg-amber-500", ring: "bg-amber-500/40", label: "Dispon\xEDvel com restri\xE7\xE3o" },
  error: { dot: "bg-red-500", ring: "bg-red-500/40", label: "Falha na conex\xE3o" },
  unknown: { dot: "bg-slate-400", ring: "bg-slate-400/30", label: "Ainda n\xE3o verificado" }
};
var CHECKING_LABEL = "Verificando conex\xE3o...";
function IntegrationStatusDot({ health }) {
  const style = STATUS_STYLE[health.status];
  if (health.checking) {
    return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
      /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
        motion.span,
        {
          className: "relative inline-flex h-3 w-3",
          "aria-label": CHECKING_LABEL,
          "data-status": "checking",
          tabIndex: 0,
          initial: { scale: 0.4, opacity: 0 },
          animate: { scale: 1, opacity: 1 },
          transition: { type: "spring", stiffness: 400, damping: 20 },
          children: [
            /* @__PURE__ */ jsx("span", { className: "absolute inset-0 rounded-full bg-sky-500/25" }),
            /* @__PURE__ */ jsx(
              motion.span,
              {
                className: "absolute inset-0 rounded-full border-2 border-sky-500 border-t-transparent",
                animate: { rotate: 360 },
                transition: { duration: 0.8, repeat: Infinity, ease: "linear" }
              }
            )
          ]
        },
        "checking"
      ) }),
      /* @__PURE__ */ jsx(TooltipContent, { children: CHECKING_LABEL })
    ] }) });
  }
  return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs("span", { className: "relative inline-flex h-3 w-3", "aria-label": style.label, "data-status": health.status, tabIndex: 0, children: [
      health.status !== "unknown" && /* @__PURE__ */ jsx(
        motion.span,
        {
          className: cn("absolute inline-flex h-full w-full rounded-full", style.ring),
          initial: { scale: 1, opacity: 0.7 },
          animate: { scale: 2.2, opacity: 0 },
          transition: { duration: 1.8, repeat: Infinity, ease: "easeOut" }
        }
      ),
      /* @__PURE__ */ jsx(
        motion.span,
        {
          className: cn("relative inline-flex h-3 w-3 rounded-full", style.dot),
          initial: { scale: 0.4 },
          animate: { scale: [0.4, 1.35, 1] },
          transition: { duration: 0.45, ease: "easeOut", times: [0, 0.6, 1] }
        },
        `${health.status}:${health.checkedAt ?? ""}`
      )
    ] }) }),
    /* @__PURE__ */ jsxs(TooltipContent, { className: "max-w-xs", children: [
      /* @__PURE__ */ jsx("p", { className: "font-medium", children: style.label }),
      health.message && /* @__PURE__ */ jsx("p", { className: "text-xs opacity-80", children: health.message }),
      health.checkedAt && /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs opacity-70", children: [
        health.source === "scheduler" ? "Verifica\xE7\xE3o autom\xE1tica" : "Teste manual",
        " em",
        " ",
        formatLogTimestamp(health.checkedAt).slice(0, 19),
        health.latencyMs !== void 0 ? ` \xB7 ${health.latencyMs} ms` : ""
      ] })
    ] })
  ] }) });
}
function EnvironmentBadge({ environment }) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      className: cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        environment === "interno" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
      ),
      children: INTEGRATION_ENVIRONMENT_LABELS[environment]
    }
  );
}

export {
  CHECKING_LABEL,
  IntegrationStatusDot,
  EnvironmentBadge
};
