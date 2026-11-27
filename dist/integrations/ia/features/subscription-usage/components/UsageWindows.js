"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { UsageBar } from "../../../../../react/metrics/UsageBar.js";
import { formatResetIn } from "../../opencode-quota/logic.js";
import { formatUsageDateTime, formatUsagePercent } from "../cycle-logic.js";
import { USAGE_WINDOWS_GRID } from "./layout.js";
/** As janelas da assinatura (5h, semanal, mensal): % com uma casa e o tempo até o reset (`UsageBar`). */
export function UsageWindows({ meters, now, subject }) {
    return (_jsx("div", { className: USAGE_WINDOWS_GRID, children: meters.map((meter) => {
            const resetIn = meter.resetsAt ? formatResetIn(meter.resetsAt, now) : null;
            return (_jsx(UsageBar, { label: meter.label, percent: meter.percent, fractionDigits: 1, ariaLabel: `${subject} ${meter.label}: ${formatUsagePercent(meter.percent)} usado${resetIn ? `, reinicia em ${resetIn}` : ""}`, detail: resetIn, detailTitle: meter.resetsAt ? `Reinicia em ${formatUsageDateTime(meter.resetsAt)}` : undefined, dataAttributes: { "data-usage-window": meter.id } }, meter.id));
        }) }));
}
