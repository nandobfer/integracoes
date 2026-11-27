"use client";
import {
  FilterGroup
} from "./chunk-D3HSHIDW.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";

// src/integrations/ia/features/ai/components/UsageKeySelect.tsx
import { KeyRound } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var USAGE_FILTERS_GRID = "grid gap-3 md:grid-cols-2";
function UsageKeySelect({ value, options, onChange }) {
  return /* @__PURE__ */ jsx(FilterGroup, { label: "Chave de API", children: /* @__PURE__ */ jsxs(Select, { value, onValueChange: onChange, children: [
    /* @__PURE__ */ jsxs(SelectTrigger, { className: "h-10 bg-transparent", "aria-label": "Chave de API", children: [
      /* @__PURE__ */ jsx(KeyRound, { className: "mr-2 h-4 w-4 text-primary opacity-50", "aria-hidden": true }),
      /* @__PURE__ */ jsx(SelectValue, {})
    ] }),
    /* @__PURE__ */ jsx(SelectContent, { children: options.map((option) => /* @__PURE__ */ jsx(SelectItem, { value: option.value, children: option.label }, option.value)) })
  ] }) });
}

export {
  USAGE_FILTERS_GRID,
  UsageKeySelect
};
