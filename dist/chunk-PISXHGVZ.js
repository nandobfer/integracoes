"use client";
import {
  tabMotionProps
} from "./chunk-ET42X3LO.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "./chunk-JNEXLWXV.js";

// src/react/central/tabs/IntegrationTabs.tsx
import { AnimatePresence, motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
var TAB_CLASS_NAME = [
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5",
  "text-sm font-medium text-muted-foreground transition-all",
  "hover:bg-background/60 hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:shadow-sm",
  "aria-selected:hover:bg-primary aria-selected:hover:text-primary-foreground"
].join(" ");
function IntegrationTabs({ tabs, active, onSelect, pendingTab, onConfirmDiscard, onCancelDiscard, label, children }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx("div", { role: "tablist", "aria-label": label, className: "flex w-full flex-wrap justify-start gap-1 rounded-xl bg-muted p-1", children: tabs.map(({ id, label: tabLabel, icon: Icon, badge }) => /* @__PURE__ */ jsxs(
      "button",
      {
        type: "button",
        role: "tab",
        id: `integration-tab-${id}`,
        "aria-selected": active === id,
        "aria-controls": `integration-panel-${id}`,
        className: TAB_CLASS_NAME,
        onClick: () => onSelect(id),
        children: [
          /* @__PURE__ */ jsx(Icon, { className: "h-4 w-4", "aria-hidden": true }),
          tabLabel,
          badge ? /* @__PURE__ */ jsx("span", { className: "rounded-full bg-background/30 px-1.5 font-mono text-[10px] tabular-nums", children: badge }) : null
        ]
      },
      id
    )) }),
    /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx(motion.div, { ...tabMotionProps, role: "tabpanel", id: `integration-panel-${active}`, "aria-labelledby": `integration-tab-${active}`, className: "flex min-w-0 flex-col gap-6", children }, active) }),
    /* @__PURE__ */ jsx(AlertDialog, { open: pendingTab !== null, onOpenChange: (open) => !open && onCancelDiscard(), children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsx(AlertDialogTitle, { children: "Descartar altera\xE7\xF5es?" }),
        /* @__PURE__ */ jsx(AlertDialogDescription, { children: "Esta aba tem altera\xE7\xF5es n\xE3o salvas. Ao trocar de aba, elas ser\xE3o descartadas." })
      ] }),
      /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx(AlertDialogAction, { onClick: onConfirmDiscard, children: "Descartar" })
      ] })
    ] }) })
  ] });
}

export {
  IntegrationTabs
};
