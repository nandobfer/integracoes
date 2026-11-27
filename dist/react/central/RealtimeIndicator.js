"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
export function RealtimeIndicator({ mode }) {
    const live = mode === "realtime";
    return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsxs(motion.span, { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, className: cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", live
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-muted text-muted-foreground"), tabIndex: 0, children: [_jsxs("span", { className: "relative flex h-2 w-2", children: [live && _jsx("span", { className: "absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" }), _jsx("span", { className: cn("relative inline-flex h-2 w-2 rounded-full", live ? "bg-emerald-500" : "bg-slate-400") })] }), live ? "Tempo real" : "Sem tempo real"] }, mode) }), _jsx(TooltipContent, { children: live
                        ? "Novos eventos aparecem automaticamente"
                        : "Tempo real indisponível: use Atualizar para buscar novos eventos" })] }) }));
}
