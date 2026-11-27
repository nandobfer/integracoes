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

// src/react/central/DebugConsoleCloseButton.tsx
import { forwardRef } from "react";
import { X } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var DebugConsoleCloseButton = forwardRef(
  function DebugConsoleCloseButton2({ className, ...props }, ref) {
    return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
      /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
        Button,
        {
          ref,
          type: "button",
          variant: "ghost",
          size: "icon",
          className: className ?? "h-8 w-8",
          "aria-label": "Fechar",
          ...props,
          children: /* @__PURE__ */ jsx(X, { className: "h-4 w-4" })
        }
      ) }),
      /* @__PURE__ */ jsx(TooltipContent, { children: "Fechar" })
    ] }) });
  }
);

export {
  DebugConsoleCloseButton
};
