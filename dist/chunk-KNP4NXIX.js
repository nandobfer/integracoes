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

// src/react/ui/icon-action.tsx
import { Loader2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function IconAction({ icon: Icon, label, disabledReason, onClick, tone = "default", busy, className }) {
  const blocked = Boolean(disabledReason) || Boolean(busy);
  return /* @__PURE__ */ jsx(TooltipProvider, { delayDuration: 200, children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
      Button,
      {
        type: "button",
        size: "icon",
        variant: "ghost",
        "aria-label": label,
        "aria-disabled": blocked || void 0,
        "aria-busy": busy || void 0,
        onClick: (event) => {
          event.stopPropagation();
          if (!blocked) onClick();
        },
        className: cn(
          "h-8 w-8 text-muted-foreground hover:text-foreground",
          Boolean(disabledReason) && "cursor-not-allowed opacity-40",
          !disabledReason && tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive",
          className
        ),
        children: busy ? /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsx(Icon, { className: "h-4 w-4", "aria-hidden": true })
      }
    ) }),
    /* @__PURE__ */ jsx(TooltipContent, { className: "max-w-64 text-xs", children: disabledReason ?? label })
  ] }) });
}

export {
  IconAction
};
