"use client";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/list/CadastroTableSkeleton.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function CadastroTableSkeleton({ columns = 5, rows = 8, className }) {
  return /* @__PURE__ */ jsx("div", { className: cn("w-full", className), children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full border-collapse", children: [
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { className: "border-b", children: Array.from({ length: columns }).map((_, i) => /* @__PURE__ */ jsx("th", { className: "text-left p-3 font-medium text-xs uppercase tracking-wider text-muted-foreground", children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-24 opacity-60" }) }, i)) }) }),
    /* @__PURE__ */ jsx("tbody", { children: Array.from({ length: rows }).map((_, i) => /* @__PURE__ */ jsx("tr", { className: "border-b", children: Array.from({ length: columns }).map((_2, j) => /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
      j === 0 && /* @__PURE__ */ jsx(Skeleton, { className: "h-6 w-6 rounded-full" }),
      /* @__PURE__ */ jsx(Skeleton, { className: cn(
        "h-3",
        j === 0 ? "w-32" : j === columns - 1 ? "w-8 ml-auto" : "w-24"
      ) })
    ] }) }, j)) }, i)) })
  ] }) }) });
}

export {
  CadastroTableSkeleton
};
