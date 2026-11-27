"use client";

// src/react/metrics/StaleBadge.tsx
import { Clock } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function StaleBadge({ title }) {
  return /* @__PURE__ */ jsxs("span", { className: "flex shrink-0 items-center gap-0.5 rounded-sm bg-warning/15 px-1 text-[10px] text-warning", title, "data-testid": "stale-badge", children: [
    /* @__PURE__ */ jsx(Clock, { className: "h-2.5 w-2.5", "aria-hidden": true }),
    "Desatualizado"
  ] });
}

export {
  StaleBadge
};
