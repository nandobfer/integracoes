"use client";
import {
  fadeUp
} from "./chunk-R55BB3VT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/feedback/ErrorState.tsx
import { motion } from "framer-motion";
import { AlertTriangle, RotateCw } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function ErrorState({
  title = "N\xE3o foi poss\xEDvel carregar os dados",
  description = "Verifique sua conex\xE3o e tente novamente.",
  onRetry
}) {
  return /* @__PURE__ */ jsxs(
    motion.div,
    {
      variants: fadeUp,
      initial: "hidden",
      animate: "visible",
      role: "alert",
      className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center",
      children: [
        /* @__PURE__ */ jsx("div", { className: "rounded-full bg-destructive/10 p-3", children: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-6 w-6 text-destructive", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs("div", { className: "max-w-sm space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-foreground", children: title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: description })
        ] }),
        onRetry && /* @__PURE__ */ jsxs(Button, { size: "sm", variant: "outline", onClick: onRetry, children: [
          /* @__PURE__ */ jsx(RotateCw, { className: "mr-2 h-3.5 w-3.5", "aria-hidden": true }),
          "Tentar novamente"
        ] })
      ]
    }
  );
}

export {
  ErrorState
};
