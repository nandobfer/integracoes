"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AnimatedNumber } from "../../../../../react/motion/AnimatedNumber.js";
import { cn } from "../../../../../react/lib/utils.js";
import { formatUsageDate, formatUsageDateTime, formatUsagePercent, usageStatusLine } from "../cycle-logic.js";
import { USAGE_HEADER_ROW } from "./layout.js";
const TONE_CLASSES = { warning: "text-warning font-medium", destructive: "text-destructive font-medium", muted: "text-muted-foreground" };
/**
 * Cabeçalho no desenho do Console do OpenCode Go: o % do mês grande e, abaixo, "<rótulo> · Renova em 5 dez · No
 * ritmo atual, atinge o limite em 1 dez" (trecho final em âmbar). O valor em US$ (`aside`) fica discreto à direita.
 */
export function SubscriptionUsageHeader({ view, label, renewalTitle, aside }) {
    const reduceMotion = useReducedMotion();
    const status = usageStatusLine(view);
    return (_jsxs("div", { className: USAGE_HEADER_ROW, children: [_jsxs("div", { className: "min-w-0 space-y-1", children: [_jsx(AnimatedNumber, { value: view.monthPercent ?? 0, formatter: (value) => formatUsagePercent(value), className: "block font-mono text-3xl font-semibold text-foreground tabular-nums" }), _jsxs("p", { className: "flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground", children: [_jsx("span", { children: label }), view.cycle && (_jsxs(_Fragment, { children: [_jsx("span", { "aria-hidden": true, children: "\u00B7" }), _jsxs("span", { title: renewalTitle ?? `Renova em ${formatUsageDateTime(view.cycle.endsAt)}`, "data-usage-renewal": true, children: ["Renova em ", formatUsageDate(view.cycle.endsAt)] })] })), _jsx(AnimatePresence, { mode: "wait", initial: false, children: status && (_jsxs(motion.span, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, className: "flex items-center gap-x-1.5", children: [_jsx("span", { "aria-hidden": true, children: "\u00B7" }), _jsx("span", { className: cn(TONE_CLASSES[status.tone]), "data-usage-status": status.tone, children: status.text })] }, status.text)) })] })] }), aside] }));
}
