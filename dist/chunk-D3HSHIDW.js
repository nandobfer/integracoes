"use client";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/list/FilterGroup.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function FilterGroup({ label, children, className }) {
  return /* @__PURE__ */ jsxs("div", { className: cn("flex flex-col gap-2", className), children: [
    /* @__PURE__ */ jsx(Label, { className: "text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: label }),
    children
  ] });
}

export {
  FilterGroup
};
