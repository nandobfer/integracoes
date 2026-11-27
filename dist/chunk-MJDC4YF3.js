"use client";
import {
  AnimatedNumber
} from "./chunk-OPPHEFB5.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/metrics/UsageBar.tsx
import { motion, useReducedMotion } from "framer-motion";
import { USAGE_LEVEL_CLASSES, USAGE_PULSE_PERCENT, usageLevel } from "@nandobfer/integracoes/modules/core/usage-level";
import { jsx, jsxs } from "react/jsx-runtime";
var percentFormatter = (fractionDigits) => (value) => fractionDigits > 0 ? `${value.toLocaleString("pt-BR", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}%` : `${Math.round(value)}%`;
var PRIMARY_CLASSES = { bar: "bg-primary", text: "text-primary" };
function UsageBar({ label, percent, ariaLabel, ariaValueText, detail, detailTitle, dataAttributes, fractionDigits = 0, tone = "level" }) {
  const reduceMotion = useReducedMotion();
  const indeterminate = percent === null;
  const used = indeterminate ? 0 : Math.min(100, Math.max(0, percent));
  const level = usageLevel(used);
  const colors = tone === "primary" ? PRIMARY_CLASSES : USAGE_LEVEL_CLASSES[level];
  const pulse = tone === "level" && level === "critical" && used >= USAGE_PULSE_PERCENT && !reduceMotion;
  const stateAttributes = tone === "level" ? { "data-level": level } : { "data-tone": tone };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1", ...stateAttributes, "data-indeterminate": indeterminate ? "true" : void 0, ...dataAttributes, children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-2 text-[11px]", children: [
      /* @__PURE__ */ jsx("span", { className: "truncate text-muted-foreground", children: label }),
      /* @__PURE__ */ jsxs("span", { className: "flex shrink-0 items-baseline gap-1.5", children: [
        detail !== void 0 && detail !== null && /* @__PURE__ */ jsx("span", { className: "text-[10px] text-muted-foreground", title: detailTitle, children: detail }),
        !indeterminate && /* @__PURE__ */ jsx(AnimatedNumber, { value: used, formatter: percentFormatter(fractionDigits), className: cn("font-mono font-semibold tabular-nums transition-colors duration-300", colors.text) })
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        role: "progressbar",
        "aria-label": ariaLabel,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": indeterminate ? void 0 : Math.round(used),
        "aria-valuetext": ariaValueText,
        className: "relative h-1.5 w-full overflow-hidden rounded-full bg-muted",
        children: indeterminate ? /* @__PURE__ */ jsx(
          motion.div,
          {
            "data-indeterminate-bar": true,
            className: cn("absolute inset-y-0 w-[30%] rounded-full", colors.bar),
            initial: { left: reduceMotion ? "35%" : "-30%" },
            animate: { left: reduceMotion ? "35%" : ["-30%", "100%"] },
            transition: reduceMotion ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
          }
        ) : /* @__PURE__ */ jsx(
          motion.div,
          {
            className: cn("h-full rounded-full transition-colors duration-300", colors.bar),
            initial: { width: 0 },
            animate: { width: `${used}%`, opacity: pulse ? [1, 0.55, 1] : 1 },
            transition: {
              width: { duration: reduceMotion ? 0 : 0.6, ease: "easeOut" },
              opacity: pulse ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }
            }
          }
        )
      }
    )
  ] });
}

export {
  UsageBar
};
