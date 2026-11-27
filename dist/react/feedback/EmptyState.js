"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Inbox } from "lucide-react";
import { Button } from "../ui/button.js";
import { fadeUp } from "../motion/presets.js";
/** Estado vazio padrão: ícone + texto pt-BR + ação opcional. */
export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction, children }) {
    return (_jsxs(motion.div, { variants: fadeUp, initial: "hidden", animate: "visible", className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center", children: [_jsx("div", { className: "rounded-full bg-muted p-3", children: _jsx(Icon, { className: "h-6 w-6 text-muted-foreground", "aria-hidden": true }) }), _jsxs("div", { className: "max-w-sm space-y-1", children: [_jsx("p", { className: "text-sm font-semibold text-foreground", children: title }), description && _jsx("p", { className: "text-xs text-muted-foreground", children: description })] }), actionLabel && onAction && (_jsx(Button, { size: "sm", variant: "outline", onClick: onAction, children: actionLabel })), children] }));
}
