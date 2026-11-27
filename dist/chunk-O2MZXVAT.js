"use client";
import {
  CHART_FORECAST_COLOR,
  CHART_GRID_COLOR,
  CHART_MUTED_COLOR
} from "./chunk-3ICQJGMV.js";

// src/integrations/ia/features/subscription-usage/components/CycleAxisStrip.tsx
import { usePlotArea, useXAxisScale } from "recharts";
import { axisDateLabel } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { USAGE_AXIS_STRIP_HEIGHT } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/components/layout";
import { jsx, jsxs } from "react/jsx-runtime";
function CycleAxisStrip({ ticks }) {
  const plot = usePlotArea();
  const scale = useXAxisScale();
  if (!plot || !scale) return null;
  const top = plot.y + plot.height + 10;
  const left = plot.x;
  const right = plot.x + plot.width;
  return /* @__PURE__ */ jsxs("g", { "data-usage-axis": true, children: [
    /* @__PURE__ */ jsx("rect", { x: left, y: top, width: plot.width, height: USAGE_AXIS_STRIP_HEIGHT, rx: 6, fill: CHART_GRID_COLOR, fillOpacity: 0.25, stroke: CHART_GRID_COLOR }),
    ticks.map((tick, index) => {
      const x = Number(scale(tick.t));
      const first = index === 0;
      const last = index === ticks.length - 1;
      const anchor = first ? "start" : last ? "end" : "middle";
      return /* @__PURE__ */ jsx(
        "text",
        {
          x: first ? Math.max(left + 8, x) : last ? Math.min(right - 8, x) : x,
          y: top + USAGE_AXIS_STRIP_HEIGHT / 2,
          dominantBaseline: "central",
          textAnchor: anchor,
          fontSize: 10,
          fontWeight: tick.highlight ? 700 : 500,
          letterSpacing: "0.04em",
          fill: tick.highlight ? CHART_FORECAST_COLOR : CHART_MUTED_COLOR,
          "data-usage-tick": tick.highlight ? "crossing" : "date",
          children: axisDateLabel(tick.t)
        },
        tick.t
      );
    })
  ] });
}

export {
  CycleAxisStrip
};
