"use client";
import {
  AnimatedNumber
} from "./chunk-OPPHEFB5.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/integrations/ia/features/subscription-usage/components/SubscriptionUsageHeader.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { formatUsageDate, formatUsageDateTime, formatUsagePercent, usageStatusLine } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { USAGE_HEADER_ROW } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/components/layout";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var TONE_CLASSES = { warning: "text-warning font-medium", destructive: "text-destructive font-medium", muted: "text-muted-foreground" };
function SubscriptionUsageHeader({ view, label, renewalTitle, aside }) {
  const reduceMotion = useReducedMotion();
  const status = usageStatusLine(view);
  return /* @__PURE__ */ jsxs("div", { className: USAGE_HEADER_ROW, children: [
    /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-1", children: [
      /* @__PURE__ */ jsx(AnimatedNumber, { value: view.monthPercent ?? 0, formatter: (value) => formatUsagePercent(value), className: "block font-mono text-3xl font-semibold text-foreground tabular-nums" }),
      /* @__PURE__ */ jsxs("p", { className: "flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground", children: [
        /* @__PURE__ */ jsx("span", { children: label }),
        view.cycle && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("span", { "aria-hidden": true, children: "\xB7" }),
          /* @__PURE__ */ jsxs("span", { title: renewalTitle ?? `Renova em ${formatUsageDateTime(view.cycle.endsAt)}`, "data-usage-renewal": true, children: [
            "Renova em ",
            formatUsageDate(view.cycle.endsAt)
          ] })
        ] }),
        /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: status && /* @__PURE__ */ jsxs(
          motion.span,
          {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: reduceMotion ? 0 : 0.2 },
            className: "flex items-center gap-x-1.5",
            children: [
              /* @__PURE__ */ jsx("span", { "aria-hidden": true, children: "\xB7" }),
              /* @__PURE__ */ jsx("span", { className: cn(TONE_CLASSES[status.tone]), "data-usage-status": status.tone, children: status.text })
            ]
          },
          status.text
        ) })
      ] })
    ] }),
    aside
  ] });
}

export {
  SubscriptionUsageHeader
};
