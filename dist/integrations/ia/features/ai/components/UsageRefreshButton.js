"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion, useReducedMotion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
/** Ação Atualizar dos painéis de consumo, com o ícone girando enquanto a consulta está em curso. */
export function UsageRefreshButton({ fetching, disabled = false, onClick }) {
    const reducedMotion = useReducedMotion();
    return (_jsxs(Button, { type: "button", variant: "outline", size: "sm", disabled: fetching || disabled, onClick: onClick, children: [_jsx(motion.span, { className: "mr-2 inline-flex", animate: { rotate: fetching && !reducedMotion ? 360 : 0 }, transition: fetching && !reducedMotion ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 }, children: _jsx(RefreshCw, { className: "h-4 w-4", "aria-hidden": true }) }), "Atualizar"] }));
}
