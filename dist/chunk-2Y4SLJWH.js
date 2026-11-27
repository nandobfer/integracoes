"use client";
import {
  formatNumberBR,
  parseBankingInputBR
} from "./chunk-DMVQZVBI.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/money-input.tsx
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
var MoneyInput = React.forwardRef(({ value, onChange, prefix = "R$", decimals = 2, className, ...props }, ref) => /* @__PURE__ */ jsxs("div", { className: "relative", children: [
  /* @__PURE__ */ jsx("span", { className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground", children: prefix }),
  /* @__PURE__ */ jsx(
    Input,
    {
      ref,
      type: "text",
      inputMode: "decimal",
      value: formatNumberBR(value || 0, decimals),
      onChange: (event) => onChange(parseBankingInputBR(event.target.value, decimals)),
      className: cn("pl-10 font-mono", className),
      ...props
    }
  )
] }));
MoneyInput.displayName = "MoneyInput";

export {
  MoneyInput
};
