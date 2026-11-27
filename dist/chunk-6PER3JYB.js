"use client";
import {
  UsageBar
} from "./chunk-MJDC4YF3.js";

// src/integrations/ia/features/subscription-usage/components/UsageWindows.tsx
import { formatResetIn } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/logic";
import { formatUsageDateTime, formatUsagePercent } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { USAGE_WINDOWS_GRID } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/components/layout";
import { jsx } from "react/jsx-runtime";
function UsageWindows({ meters, now, subject }) {
  return /* @__PURE__ */ jsx("div", { className: USAGE_WINDOWS_GRID, children: meters.map((meter) => {
    const resetIn = meter.resetsAt ? formatResetIn(meter.resetsAt, now) : null;
    return /* @__PURE__ */ jsx(
      UsageBar,
      {
        label: meter.label,
        percent: meter.percent,
        fractionDigits: 1,
        ariaLabel: `${subject} ${meter.label}: ${formatUsagePercent(meter.percent)} usado${resetIn ? `, reinicia em ${resetIn}` : ""}`,
        detail: resetIn,
        detailTitle: meter.resetsAt ? `Reinicia em ${formatUsageDateTime(meter.resetsAt)}` : void 0,
        dataAttributes: { "data-usage-window": meter.id }
      },
      meter.id
    );
  }) });
}

export {
  UsageWindows
};
