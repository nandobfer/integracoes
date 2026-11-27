// src/core/usage-level.ts
var USAGE_WARNING_PERCENT = 60;
var USAGE_CRITICAL_PERCENT = 85;
var USAGE_PULSE_PERCENT = 95;
function usageLevel(percent) {
  if (percent >= USAGE_CRITICAL_PERCENT) return "critical";
  if (percent >= USAGE_WARNING_PERCENT) return "warning";
  return "ok";
}
var RANK = { ok: 0, warning: 1, critical: 2 };
function worstUsageLevel(levels) {
  let worst = null;
  for (const level of levels) if (worst === null || RANK[level] > RANK[worst]) worst = level;
  return worst;
}
var USAGE_LEVEL_CLASSES = {
  ok: { bar: "bg-success", text: "text-success", dot: "bg-success" },
  warning: { bar: "bg-warning", text: "text-warning", dot: "bg-warning" },
  critical: { bar: "bg-destructive", text: "text-destructive", dot: "bg-destructive" }
};
var USAGE_UNKNOWN_DOT_CLASS = "bg-muted-foreground";

export { USAGE_CRITICAL_PERCENT, USAGE_LEVEL_CLASSES, USAGE_PULSE_PERCENT, USAGE_UNKNOWN_DOT_CLASS, USAGE_WARNING_PERCENT, usageLevel, worstUsageLevel };
