"use client";

// src/integrations/ia/features/subscription-usage/components/LegendBar.tsx
import { jsx } from "react/jsx-runtime";
function LegendBar({ color, dotted = false }) {
  if (dotted) {
    return /* @__PURE__ */ jsx("span", { className: "inline-flex h-3 w-[3px] shrink-0 flex-col justify-between", "aria-hidden": true, children: [0, 1, 2].map((index) => /* @__PURE__ */ jsx("span", { className: "block h-[2px] w-[3px] rounded-full", style: { backgroundColor: color } }, index)) });
  }
  return /* @__PURE__ */ jsx("span", { className: "inline-block h-3 w-[3px] shrink-0 rounded-full", style: { backgroundColor: color }, "aria-hidden": true });
}

export {
  LegendBar
};
