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

// src/react/central/IconAction.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function IconAction({ label, icon, className, variant = "ghost", ...props }) {
  return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { type: "button", variant, size: "icon", className: cn("h-8 w-8", className), "aria-label": label, ...props, children: icon }) }),
    /* @__PURE__ */ jsx(TooltipContent, { children: label })
  ] }) });
}

export {
  IconAction
};
