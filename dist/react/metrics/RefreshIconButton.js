"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { motion, useReducedMotion } from "framer-motion";
import { RefreshCw } from "lucide-react";
/** Botão "Atualizar" dos painéis de consumo (quota do OpenCode e recursos do servidor). */
export function RefreshIconButton({ onClick, busy, disabled, ariaLabel }) {
    const reduceMotion = useReducedMotion();
    return (_jsx("button", { type: "button", onClick: onClick, disabled: disabled, "aria-label": ariaLabel, title: "Atualizar", className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60", children: _jsx(motion.span, { animate: busy && !reduceMotion ? { rotate: 360 } : { rotate: 0 }, transition: busy ? { duration: 0.8, repeat: Infinity, ease: "linear" } : { duration: 0 }, className: "flex", children: _jsx(RefreshCw, { className: "h-3.5 w-3.5", "aria-hidden": true }) }) }));
}
