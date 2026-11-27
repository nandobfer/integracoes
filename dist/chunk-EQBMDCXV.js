"use client";

// src/react/metrics/charts/ChartDataTable.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function ChartDataTable({
  label,
  columns,
  rows
}) {
  return /* @__PURE__ */ jsx("div", { className: "sr-only", role: "group", "aria-label": label, children: /* @__PURE__ */ jsxs("table", { children: [
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: columns.map((column) => /* @__PURE__ */ jsx("th", { scope: "col", children: column.label }, column.key)) }) }),
    /* @__PURE__ */ jsx("tbody", { children: rows.map((row, index) => /* @__PURE__ */ jsx("tr", { "data-barra": true, children: columns.map((column) => /* @__PURE__ */ jsx("td", { children: row[column.key] }, column.key)) }, index)) })
  ] }) });
}

export {
  ChartDataTable
};
