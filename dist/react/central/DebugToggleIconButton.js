"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Bug } from "lucide-react";
import { Button } from "../ui/button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
/** Botão de debug do título (integrações e outras fontes do app): abre/fecha a coluna de logs. */
export function DebugToggleIconButton({ visible = true, open, onToggle, panelId, className = "ml-auto shrink-0" }) {
    const label = open ? "Fechar logs de debug" : "Abrir logs de debug";
    return (_jsx(AnimatePresence, { initial: false, children: visible && (_jsx(motion.div, { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.15 }, className: className, children: _jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", onClick: onToggle, "aria-label": label, "aria-expanded": open, "aria-controls": panelId, className: cn(open && "bg-accent text-primary"), children: _jsx(Bug, { className: "h-4 w-4" }) }) }), _jsx(TooltipContent, { children: label })] }) }) }, "debug-toggle")) }));
}
