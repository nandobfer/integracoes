"use client";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/UsageRefreshButton.tsx
import { motion, useReducedMotion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function UsageRefreshButton({ fetching, disabled = false, onClick }) {
  const reducedMotion = useReducedMotion();
  return /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", disabled: fetching || disabled, onClick, children: [
    /* @__PURE__ */ jsx(
      motion.span,
      {
        className: "mr-2 inline-flex",
        animate: { rotate: fetching && !reducedMotion ? 360 : 0 },
        transition: fetching && !reducedMotion ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 },
        children: /* @__PURE__ */ jsx(RefreshCw, { className: "h-4 w-4", "aria-hidden": true })
      }
    ),
    "Atualizar"
  ] });
}

export {
  UsageRefreshButton
};
