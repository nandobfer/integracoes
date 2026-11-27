"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChartTooltipFrame } from "../../../../../react/ui/chart.js";
import { formatUsageFullDate, formatUsagePercent } from "../cycle-logic.js";
import { CHART_FORECAST_COLOR, CHART_USAGE_COLOR } from "./chart-style.js";
import { LegendBar } from "./LegendBar.js";
/** Tooltip de um ponto: data (São Paulo) e, no trecho verde, uso do dia e acumulado; no amarelo, previsão do dia e acumulado previsto. */
export function CycleChartTooltip({ active, label, points }) {
    if (!active || typeof label !== "number")
        return null;
    const point = points.find((item) => item.t === label);
    if (!point)
        return null;
    const rows = [];
    if (point.dayPercent !== null)
        rows.push({ key: "day", label: "Uso do dia", value: formatUsagePercent(point.dayPercent, 2) });
    if (point.usage !== null)
        rows.push({ key: "usage", label: "Acumulado", value: formatUsagePercent(point.usage), color: CHART_USAGE_COLOR });
    if (point.dayForecast !== null)
        rows.push({ key: "dayForecast", label: "Previsão do dia", value: formatUsagePercent(point.dayForecast, 2) });
    if (point.forecast !== null && point.usage === null)
        rows.push({ key: "forecast", label: "Acumulado previsto", value: formatUsagePercent(point.forecast), color: CHART_FORECAST_COLOR });
    return (_jsxs(ChartTooltipFrame, { children: [_jsx("span", { className: "font-medium text-foreground", children: formatUsageFullDate(Date.parse(`${point.date}T12:00:00.000Z`)) }), rows.length === 0 ? (_jsx("p", { className: "text-muted-foreground", children: "Sem dados" })) : (_jsx("div", { className: "grid gap-1.5", children: rows.map((row) => (_jsxs("div", { className: "flex items-center gap-2", "data-usage-tooltip-row": row.key, children: [row.color ? _jsx(LegendBar, { color: row.color }) : _jsx("span", { className: "w-[3px] shrink-0", "aria-hidden": true }), _jsx("span", { className: "flex-1 text-muted-foreground", children: row.label }), _jsx("span", { className: "font-mono font-medium text-foreground tabular-nums", children: row.value })] }, row.key))) }))] }));
}
