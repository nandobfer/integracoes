"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "../ui/button.js";
import { fadeUp } from "../motion/presets.js";
/** Estado de erro padrão, com "Tentar novamente". */
export function ErrorState({ title = "Não foi possível carregar os dados", description = "Verifique sua conexão e tente novamente.", onRetry, }) {
    return (_jsxs(motion.div, { variants: fadeUp, initial: "hidden", animate: "visible", role: "alert", className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center", children: [_jsx("div", { className: "rounded-full bg-destructive/10 p-3", children: _jsx(AlertTriangle, { className: "h-6 w-6 text-destructive", "aria-hidden": true }) }), _jsxs("div", { className: "max-w-sm space-y-1", children: [_jsx("p", { className: "text-sm font-semibold text-foreground", children: title }), _jsx("p", { className: "text-xs text-muted-foreground", children: description })] }), onRetry && (_jsxs(Button, { size: "sm", variant: "outline", onClick: onRetry, children: [_jsx(RotateCw, { className: "mr-2 h-3.5 w-3.5", "aria-hidden": true }), "Tentar novamente"] }))] }));
}
