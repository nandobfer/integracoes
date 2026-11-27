"use client";

// src/react/metrics/charts/palette.ts
var CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
function colorAt(index) {
  return CHART_COLORS[index % CHART_COLORS.length];
}
var LINE_SERIES_COLORS = [
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-6)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-7)",
  "var(--chart-8)",
  "var(--chart-9)",
  "var(--chart-10)",
  "var(--chart-1)"
];
var LINE_SERIES_DASHES = [void 0, "6 3", "2 3"];
function lineStyleAt(index) {
  const colors = LINE_SERIES_COLORS.length;
  return { color: LINE_SERIES_COLORS[index % colors], dash: LINE_SERIES_DASHES[Math.floor(index / colors) % LINE_SERIES_DASHES.length] };
}
var DASH_PATTERNS = { solid: void 0, dashed: "6 3", dotted: "2 3" };
function dashPattern(dash) {
  return DASH_PATTERNS[dash ?? "solid"];
}
var SEMANTIC_COLORS = {
  green: "var(--chart-positive-1)",
  blue: "var(--chart-positive-2)",
  purple: "var(--chart-info-1)",
  pink: "var(--chart-info-2)",
  white: "var(--chart-info-3)",
  red: "var(--chart-negative-1)",
  orange: "var(--chart-negative-2)",
  yellow: "var(--chart-negative-3)"
};
var SINGLE_MEASURE_COLOR = SEMANTIC_COLORS.purple;

export {
  CHART_COLORS,
  colorAt,
  LINE_SERIES_COLORS,
  LINE_SERIES_DASHES,
  lineStyleAt,
  dashPattern,
  SEMANTIC_COLORS,
  SINGLE_MEASURE_COLOR
};
