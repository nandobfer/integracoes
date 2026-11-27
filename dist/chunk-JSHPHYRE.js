"use client";
import {
  AnimatedNumber
} from "./chunk-OPPHEFB5.js";

// src/integrations/ia/features/ai/components/UsageBreakdownTable.tsx
import { formatTokens, formatTokensCompact, formatUsd } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage";
import { jsx, jsxs } from "react/jsx-runtime";
var HEADER = "p-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground";
var CELL = "p-2 align-middle";
function Tokens({ value }) {
  return value === null ? /* @__PURE__ */ jsx("span", { className: "text-muted-foreground", title: "M\xE9trica n\xE3o informada", children: "\u2014" }) : /* @__PURE__ */ jsx("span", { title: formatTokens(value), children: /* @__PURE__ */ jsx(AnimatedNumber, { value, formatter: formatTokensCompact, duration: 0.2 }) });
}
function Cost({ value }) {
  return value === null ? /* @__PURE__ */ jsx("span", { className: "text-muted-foreground", title: "M\xE9trica n\xE3o informada", children: "\u2014" }) : /* @__PURE__ */ jsx(AnimatedNumber, { value, formatter: formatUsd, duration: 0.2 });
}
function Row({ label, row, bold, showCost }) {
  return /* @__PURE__ */ jsxs("tr", { className: bold ? "border-t bg-muted/30 font-semibold" : "border-t", children: [
    /* @__PURE__ */ jsx("td", { className: CELL, children: label }),
    /* @__PURE__ */ jsx("td", { className: `${CELL} tabular-nums`, children: row.requests.toLocaleString("pt-BR") }),
    /* @__PURE__ */ jsx("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx(Tokens, { value: row.inputTokens }) }),
    /* @__PURE__ */ jsx("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx(Tokens, { value: row.outputTokens }) }),
    /* @__PURE__ */ jsx("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx(Tokens, { value: row.totalTokens }) }),
    showCost && /* @__PURE__ */ jsx("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx(Cost, { value: row.costUsd }) })
  ] });
}
function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost = true }) {
  return /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
      /* @__PURE__ */ jsx("th", { className: HEADER, children: firstColumnLabel }),
      /* @__PURE__ */ jsx("th", { className: HEADER, children: "Chamadas" }),
      /* @__PURE__ */ jsx("th", { className: HEADER, children: "Entrada" }),
      /* @__PURE__ */ jsx("th", { className: HEADER, children: "Sa\xEDda" }),
      /* @__PURE__ */ jsx("th", { className: HEADER, children: "Total" }),
      showCost && /* @__PURE__ */ jsx("th", { className: HEADER, children: "Custo (USD)" })
    ] }) }),
    /* @__PURE__ */ jsxs("tbody", { children: [
      rows.map((row) => /* @__PURE__ */ jsx(Row, { label: row.label, row, showCost }, row.key)),
      /* @__PURE__ */ jsx(Row, { label: "Total", row: total, bold: true, showCost })
    ] })
  ] }) });
}

export {
  UsageBreakdownTable
};
