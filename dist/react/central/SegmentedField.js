"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Label } from "../ui/label.js";
import { cn } from "../lib/utils.js";
/**
 * Campo `segmented`: opções em botões lado a lado (grupo de rádio acessível). O destaque da
 * opção ativa entra com fade/escala — sem `layoutId`, que já deixou esta página em branco.
 */
export function SegmentedField({ field, value, onChange, disabled }) {
    const labelId = `field-${field.key}-label`;
    const current = value || String(field.defaultValue ?? "");
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsxs(Label, { id: labelId, children: [field.label, field.required && _jsx("span", { className: "text-destructive", children: " *" })] }), _jsx("div", { role: "radiogroup", "aria-labelledby": labelId, className: "inline-flex h-10 w-full rounded-md border bg-muted/40 p-1", children: (field.options ?? []).map((option) => {
                    const selected = option.value === current;
                    return (_jsxs("button", { type: "button", role: "radio", "aria-checked": selected, disabled: disabled, onClick: () => !selected && onChange(option.value), className: cn("relative flex-1 rounded-sm px-3 text-sm font-medium transition-colors", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60", selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"), children: [_jsx(AnimatePresence, { initial: false, children: selected && (_jsx(motion.span, { "aria-hidden": true, className: "absolute inset-0 rounded-sm bg-background shadow-sm", initial: { opacity: 0, scale: 0.94 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.94 }, transition: { duration: 0.18, ease: "easeOut" } }, "active")) }), _jsx("span", { className: "relative", children: option.label })] }, option.value));
                }) }), field.description && _jsx("p", { className: "text-xs text-muted-foreground", children: field.description })] }));
}
