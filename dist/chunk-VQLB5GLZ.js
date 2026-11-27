"use client";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/field-trigger.tsx
import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var FieldTrigger = forwardRef(function FieldTrigger2({ placeholder, value, invalid, className, ...props }, ref) {
  return /* @__PURE__ */ jsxs(
    "button",
    {
      ref,
      type: "button",
      "data-invalid": invalid || void 0,
      className: cn(
        "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 data-[invalid=true]:border-destructive",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", children: value ?? /* @__PURE__ */ jsx("span", { className: "text-muted-foreground", children: placeholder }) }),
        /* @__PURE__ */ jsx(ChevronDown, { className: "h-4 w-4 shrink-0 text-muted-foreground opacity-60", "aria-hidden": true })
      ]
    }
  );
});

export {
  FieldTrigger
};
