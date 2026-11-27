"use client";
import {
  ChartDataTable
} from "./chunk-EQBMDCXV.js";
import {
  useChartAnimation
} from "./chunk-6ZHZUGJI.js";
import {
  CycleAxisStrip
} from "./chunk-O2MZXVAT.js";
import {
  CycleChartTooltip
} from "./chunk-OHDWM76M.js";
import {
  ChartContainer,
  ChartTooltip
} from "./chunk-PX2ORJWJ.js";
import {
  LegendBar
} from "./chunk-OZKTY4SI.js";
import {
  CHART_CARD_COLOR,
  CHART_CEILING_COLOR,
  CHART_CEILING_DASH,
  CHART_CEILING_OPACITY,
  CHART_FORECAST_COLOR,
  CHART_GRID_COLOR,
  CHART_GRID_OPACITY,
  CHART_MUTED_COLOR,
  CHART_USAGE_COLOR
} from "./chunk-3ICQJGMV.js";

// src/integrations/ia/features/subscription-usage/components/CycleUsageChart.tsx
import { useId } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { formatUsageDate, formatUsageFullDate, formatUsagePercent, cycleAxisTicks, cycleYTicks } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { USAGE_AXIS_STRIP_HEIGHT, USAGE_CHART_HEIGHT } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/components/layout";
import { jsx, jsxs } from "react/jsx-runtime";
var CONFIG = {
  usage: { label: "Uso", color: CHART_USAGE_COLOR },
  forecast: { label: "Previs\xE3o", color: CHART_FORECAST_COLOR }
};
var TABLE_COLUMNS = [
  { key: "date", label: "Data" },
  { key: "day", label: "Uso do dia" },
  { key: "usage", label: "Acumulado" },
  { key: "dayForecast", label: "Previs\xE3o do dia" },
  { key: "forecast", label: "Previs\xE3o" }
];
var LEGEND = [
  { key: "usage", label: "Uso", color: CHART_USAGE_COLOR, dotted: false },
  { key: "forecast", label: "Previs\xE3o", color: CHART_FORECAST_COLOR, dotted: false },
  { key: "ceiling", label: "Teto mensal", color: CHART_CEILING_COLOR, dotted: true }
];
var pct = (value) => value === null ? "\u2014" : formatUsagePercent(value);
var hollow = (color) => ({ r: 4.5, fill: CHART_CARD_COLOR, stroke: color, strokeWidth: 2 });
function CycleUsageChart({ chart, dailyAverage, subject }) {
  const animate = useChartAnimation();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const startMs = Date.parse(chart.cycle.startsAt);
  const endMs = Date.parse(chart.cycle.endsAt);
  const ticks = cycleYTicks(chart.yMax);
  const axisTicks = cycleAxisTicks(startMs, endMs, chart.crossing?.t ?? null);
  const ariaLabel = chart.cycle.current ? `Uso acumulado do ciclo atual da assinatura ${subject}` : `Uso acumulado do ciclo da assinatura ${subject}`;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    !chart.cycle.current && /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", "data-usage-cycle": "past", children: [
      "Ciclo de ",
      formatUsageDate(chart.cycle.startsAt),
      " a ",
      formatUsageDate(chart.cycle.endsAt)
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsx(ChartContainer, { config: CONFIG, role: "img", "aria-label": ariaLabel, className: "aspect-auto w-full", style: { height: USAGE_CHART_HEIGHT }, children: /* @__PURE__ */ jsxs(ComposedChart, { data: chart.points, margin: { top: 24, right: 24, bottom: USAGE_AXIS_STRIP_HEIGHT + 12, left: 0 }, children: [
        /* @__PURE__ */ jsxs("defs", { children: [
          /* @__PURE__ */ jsxs("linearGradient", { id: `usage-area-${id}`, x1: "0", y1: "0", x2: "0", y2: "1", children: [
            /* @__PURE__ */ jsx("stop", { offset: "0%", stopColor: CHART_USAGE_COLOR, stopOpacity: 0.18 }),
            /* @__PURE__ */ jsx("stop", { offset: "100%", stopColor: CHART_USAGE_COLOR, stopOpacity: 0 })
          ] }),
          /* @__PURE__ */ jsx("pattern", { id: `usage-hatch-${id}`, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)", children: /* @__PURE__ */ jsx("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: CHART_FORECAST_COLOR, strokeOpacity: 0.14, strokeWidth: 2 }) })
        ] }),
        /* @__PURE__ */ jsx(CartesianGrid, { vertical: false, stroke: CHART_GRID_COLOR, strokeOpacity: CHART_GRID_OPACITY }),
        /* @__PURE__ */ jsx(XAxis, { dataKey: "t", type: "number", scale: "time", domain: [startMs, endMs], hide: true }),
        /* @__PURE__ */ jsx(YAxis, { domain: [0, chart.yMax], ticks, width: 44, tickLine: false, axisLine: false, tick: { fontSize: 11, fill: CHART_MUTED_COLOR }, tickFormatter: (value) => `${value}%` }),
        /* @__PURE__ */ jsx(ChartTooltip, { cursor: { stroke: CHART_GRID_COLOR }, content: /* @__PURE__ */ jsx(CycleChartTooltip, { points: chart.points }) }),
        /* @__PURE__ */ jsx(ReferenceLine, { y: 100, stroke: CHART_CEILING_COLOR, strokeOpacity: CHART_CEILING_OPACITY, strokeWidth: 1.5, strokeDasharray: CHART_CEILING_DASH }),
        chart.today && /* @__PURE__ */ jsx(ReferenceLine, { x: chart.today.t, stroke: CHART_GRID_COLOR, strokeDasharray: "3 3" }),
        chart.crossing && /* @__PURE__ */ jsx(ReferenceLine, { x: chart.crossing.t, stroke: CHART_GRID_COLOR, strokeDasharray: "3 3" }),
        /* @__PURE__ */ jsx(Area, { type: "linear", dataKey: "forecast", stroke: "none", fill: `url(#usage-hatch-${id})`, connectNulls: true, isAnimationActive: animate, activeDot: false }),
        /* @__PURE__ */ jsx(Area, { type: "monotone", dataKey: "usage", stroke: CHART_USAGE_COLOR, strokeWidth: 2, fill: `url(#usage-area-${id})`, dot: false, activeDot: false, connectNulls: false, isAnimationActive: animate }),
        /* @__PURE__ */ jsx(Line, { type: "linear", dataKey: "forecast", stroke: CHART_FORECAST_COLOR, strokeWidth: 2, dot: false, activeDot: false, connectNulls: true, isAnimationActive: animate }),
        chart.today && /* @__PURE__ */ jsx(ReferenceDot, { x: chart.today.t, y: chart.today.percent, ...hollow(CHART_USAGE_COLOR) }),
        chart.crossing && /* @__PURE__ */ jsx(ReferenceDot, { x: chart.crossing.t, y: chart.crossing.value, ...hollow(CHART_FORECAST_COLOR) }),
        chart.forecastEnd && /* @__PURE__ */ jsx(
          ReferenceDot,
          {
            x: chart.forecastEnd.t,
            y: chart.forecastEnd.percent,
            ...hollow(CHART_FORECAST_COLOR),
            label: { value: formatUsagePercent(chart.forecastEnd.percent, 0), position: "top", offset: 10, fill: CHART_FORECAST_COLOR, fontSize: 11, fontWeight: 700 }
          }
        ),
        /* @__PURE__ */ jsx(CycleAxisStrip, { ticks: axisTicks })
      ] }) }),
      /* @__PURE__ */ jsx(
        ChartDataTable,
        {
          label: ariaLabel,
          columns: TABLE_COLUMNS,
          rows: chart.points.map((point) => ({ date: formatUsageFullDate(Date.parse(`${point.date}T12:00:00.000Z`)), day: pct(point.dayPercent), usage: pct(point.usage), dayForecast: pct(point.dayForecast), forecast: pct(point.forecast) }))
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground", children: [
      dailyAverage !== null ? /* @__PURE__ */ jsxs("span", { "data-usage-average": true, children: [
        "M\xE9dia de ",
        /* @__PURE__ */ jsx("strong", { className: "font-semibold text-foreground", children: formatUsagePercent(dailyAverage) }),
        " por dia"
      ] }) : /* @__PURE__ */ jsx("span", {}),
      /* @__PURE__ */ jsx("ul", { className: "flex flex-wrap items-center gap-4", "aria-label": "Legenda", children: LEGEND.map((item) => /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-1.5", "data-usage-legend": item.key, children: [
        /* @__PURE__ */ jsx(LegendBar, { color: item.color, dotted: item.dotted }),
        item.label
      ] }, item.key)) })
    ] })
  ] });
}

export {
  CycleUsageChart
};
