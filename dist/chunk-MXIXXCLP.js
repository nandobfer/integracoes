"use client";
import {
  PresetDateRangeFilter
} from "./chunk-XJBWIK3P.js";
import {
  USAGE_FILTERS_GRID,
  UsageKeySelect
} from "./chunk-KIEXSY4O.js";
import {
  FilterGroup
} from "./chunk-D3HSHIDW.js";

// src/integrations/ia/features/ai/components/UsageFiltersBar.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function UsageFiltersBar({ range, onRangeChange, keyFilter }) {
  return /* @__PURE__ */ jsxs("div", { className: keyFilter ? USAGE_FILTERS_GRID : void 0, children: [
    /* @__PURE__ */ jsx(FilterGroup, { label: "Per\xEDodo", children: /* @__PURE__ */ jsx(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => onRangeChange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }),
    keyFilter && /* @__PURE__ */ jsx(UsageKeySelect, { value: keyFilter.value, options: keyFilter.options, onChange: keyFilter.setValue })
  ] });
}

export {
  UsageFiltersBar
};
