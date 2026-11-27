"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../../ui/alert-dialog.js";
import { tabMotionProps } from "../../motion/tab-motion.js";
const TAB_CLASS_NAME = [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5",
    "text-sm font-medium text-muted-foreground transition-all",
    "hover:bg-background/60 hover:text-foreground",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:shadow-sm",
    "aria-selected:hover:bg-primary aria-selected:hover:text-primary-foreground",
].join(" ");
/** Abas da página de uma integração, com troca animada e confirmação de descarte. */
export function IntegrationTabs({ tabs, active, onSelect, pendingTab, onConfirmDiscard, onCancelDiscard, label, children }) {
    return (_jsxs("div", { className: "flex flex-col gap-6", children: [_jsx("div", { role: "tablist", "aria-label": label, className: "flex w-full flex-wrap justify-start gap-1 rounded-xl bg-muted p-1", children: tabs.map(({ id, label: tabLabel, icon: Icon, badge }) => (_jsxs("button", { type: "button", role: "tab", id: `integration-tab-${id}`, "aria-selected": active === id, "aria-controls": `integration-panel-${id}`, className: TAB_CLASS_NAME, onClick: () => onSelect(id), children: [_jsx(Icon, { className: "h-4 w-4", "aria-hidden": true }), tabLabel, badge ? _jsx("span", { className: "rounded-full bg-background/30 px-1.5 font-mono text-[10px] tabular-nums", children: badge }) : null] }, id))) }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsx(motion.div, { ...tabMotionProps, role: "tabpanel", id: `integration-panel-${active}`, "aria-labelledby": `integration-tab-${active}`, className: "flex min-w-0 flex-col gap-6", children: children }, active) }), _jsx(AlertDialog, { open: pendingTab !== null, onOpenChange: (open) => !open && onCancelDiscard(), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Descartar altera\u00E7\u00F5es?" }), _jsx(AlertDialogDescription, { children: "Esta aba tem altera\u00E7\u00F5es n\u00E3o salvas. Ao trocar de aba, elas ser\u00E3o descartadas." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: onConfirmDiscard, children: "Descartar" })] })] }) })] }));
}
