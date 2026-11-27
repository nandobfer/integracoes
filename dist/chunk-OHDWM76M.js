"use client";
import {
  ChartTooltipFrame
} from "./chunk-PX2ORJWJ.js";
import {
  LegendBar
} from "./chunk-OZKTY4SI.js";
import {
  CHART_FORECAST_COLOR,
  CHART_USAGE_COLOR
} from "./chunk-3ICQJGMV.js";

// src/integrations/ia/features/subscription-usage/components/CycleChartTooltip.tsx
import { formatUsageFullDate, formatUsagePercent } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { jsx, jsxs } from "react/jsx-runtime";
function CycleChartTooltip({ active, label, points }) {
  if (!active || typeof label !== "number") return null;
  const point = points.find((item) => item.t === label);
  if (!point) return null;
  const rows = [];
  if (point.dayPercent !== null) rows.push({ key: "day", label: "Uso do dia", value: formatUsagePercent(point.dayPercent, 2) });
  if (point.usage !== null) rows.push({ key: "usage", label: "Acumulado", value: formatUsagePercent(point.usage), color: CHART_USAGE_COLOR });
  if (point.dayForecast !== null) rows.push({ key: "dayForecast", label: "Previs\xE3o do dia", value: formatUsagePercent(point.dayForecast, 2) });
  if (point.forecast !== null && point.usage === null) rows.push({ key: "forecast", label: "Acumulado previsto", value: formatUsagePercent(point.forecast), color: CHART_FORECAST_COLOR });
  return /* @__PURE__ */ jsxs(ChartTooltipFrame, { children: [
    /* @__PURE__ */ jsx("span", { className: "font-medium text-foreground", children: formatUsageFullDate(Date.parse(`${point.date}T12:00:00.000Z`)) }),
    rows.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Sem dados" }) : /* @__PURE__ */ jsx("div", { className: "grid gap-1.5", children: rows.map((row) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", "data-usage-tooltip-row": row.key, children: [
      row.color ? /* @__PURE__ */ jsx(LegendBar, { color: row.color }) : /* @__PURE__ */ jsx("span", { className: "w-[3px] shrink-0", "aria-hidden": true }),
      /* @__PURE__ */ jsx("span", { className: "flex-1 text-muted-foreground", children: row.label }),
      /* @__PURE__ */ jsx("span", { className: "font-mono font-medium text-foreground tabular-nums", children: row.value })
    ] }, row.key)) })
  ] });
}

export {
  CycleChartTooltip
};
