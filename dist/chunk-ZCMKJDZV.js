"use client";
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

// src/react/central/DebugToggleIconButton.tsx
import { AnimatePresence, motion } from "framer-motion";
import { Bug } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function DebugToggleIconButton({ visible = true, open, onToggle, panelId, className = "ml-auto shrink-0" }) {
  const label = open ? "Fechar logs de debug" : "Abrir logs de debug";
  return /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: visible && /* @__PURE__ */ jsx(motion.div, { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.15 }, className, children: /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", size: "icon", onClick: onToggle, "aria-label": label, "aria-expanded": open, "aria-controls": panelId, className: cn(open && "bg-accent text-primary"), children: /* @__PURE__ */ jsx(Bug, { className: "h-4 w-4" }) }) }),
    /* @__PURE__ */ jsx(TooltipContent, { children: label })
  ] }) }) }, "debug-toggle") });
}

export {
  DebugToggleIconButton
};
