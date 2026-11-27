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

// src/react/central/RealtimeIndicator.tsx
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
function RealtimeIndicator({ mode }) {
  const live = mode === "realtime";
  return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
      motion.span,
      {
        initial: { opacity: 0, scale: 0.9 },
        animate: { opacity: 1, scale: 1 },
        className: cn(
          "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
          live ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"
        ),
        tabIndex: 0,
        children: [
          /* @__PURE__ */ jsxs("span", { className: "relative flex h-2 w-2", children: [
            live && /* @__PURE__ */ jsx("span", { className: "absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" }),
            /* @__PURE__ */ jsx("span", { className: cn("relative inline-flex h-2 w-2 rounded-full", live ? "bg-emerald-500" : "bg-slate-400") })
          ] }),
          live ? "Tempo real" : "Sem tempo real"
        ]
      },
      mode
    ) }),
    /* @__PURE__ */ jsx(TooltipContent, { children: live ? "Novos eventos aparecem automaticamente" : "Tempo real indispon\xEDvel: use Atualizar para buscar novos eventos" })
  ] }) });
}

export {
  RealtimeIndicator
};
