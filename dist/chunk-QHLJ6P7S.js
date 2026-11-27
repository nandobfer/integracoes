"use client";

// src/react/metrics/RefreshIconButton.tsx
import { motion, useReducedMotion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { jsx } from "react/jsx-runtime";
function RefreshIconButton({ onClick, busy, disabled, ariaLabel }) {
  const reduceMotion = useReducedMotion();
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      onClick,
      disabled,
      "aria-label": ariaLabel,
      title: "Atualizar",
      className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60",
      children: /* @__PURE__ */ jsx(motion.span, { animate: busy && !reduceMotion ? { rotate: 360 } : { rotate: 0 }, transition: busy ? { duration: 0.8, repeat: Infinity, ease: "linear" } : { duration: 0 }, className: "flex", children: /* @__PURE__ */ jsx(RefreshCw, { className: "h-3.5 w-3.5", "aria-hidden": true }) })
    }
  );
}

export {
  RefreshIconButton
};
