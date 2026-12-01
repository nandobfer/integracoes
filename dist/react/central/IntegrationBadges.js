"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
import { INTEGRATION_SOURCE_LABELS } from "../../index.js";
import { formatLogTimestamp } from "../../core/log-format.js";
const STATUS_STYLE = {
    ok: { dot: "bg-emerald-500", ring: "bg-emerald-500/40", label: "Conectado" },
    warn: { dot: "bg-amber-500", ring: "bg-amber-500/40", label: "Disponível com restrição" },
    error: { dot: "bg-red-500", ring: "bg-red-500/40", label: "Falha na conexão" },
    unknown: { dot: "bg-slate-400", ring: "bg-slate-400/30", label: "Ainda não verificado" },
    // Neutro e vazado: a falta de teste de conexão não é falha nem "ainda não verificado".
    untested: { dot: "border-2 border-muted-foreground/60 bg-transparent", ring: "", label: "Sem teste de conexão" },
};
/** Estados sem pulso (nada foi verificado). */
const STILL_STATUSES = new Set(["unknown", "untested"]);
export const CHECKING_LABEL = "Verificando conexão...";
export function IntegrationStatusDot({ health }) {
    const style = STATUS_STYLE[health.status];
    if (health.checking) {
        return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsxs(motion.span, { className: "relative inline-flex h-3 w-3", "aria-label": CHECKING_LABEL, "data-status": "checking", tabIndex: 0, initial: { scale: 0.4, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: "spring", stiffness: 400, damping: 20 }, children: [_jsx("span", { className: "absolute inset-0 rounded-full bg-sky-500/25" }), _jsx(motion.span, { className: "absolute inset-0 rounded-full border-2 border-sky-500 border-t-transparent", animate: { rotate: 360 }, transition: { duration: 0.8, repeat: Infinity, ease: "linear" } })] }, "checking") }), _jsx(TooltipContent, { children: CHECKING_LABEL })] }) }));
    }
    return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsxs("span", { className: "relative inline-flex h-3 w-3", "aria-label": style.label, "data-status": health.status, tabIndex: 0, children: [!STILL_STATUSES.has(health.status) && (_jsx(motion.span, { className: cn("absolute inline-flex h-full w-full rounded-full", style.ring), initial: { scale: 1, opacity: 0.7 }, animate: { scale: 2.2, opacity: 0 }, transition: { duration: 1.8, repeat: Infinity, ease: "easeOut" } })), _jsx(motion.span, { className: cn("relative inline-flex h-3 w-3 rounded-full", style.dot), initial: { scale: 0.4 }, animate: { scale: [0.4, 1.35, 1] }, 
                                // Tween: spring não aceita mais de dois keyframes.
                                transition: { duration: 0.45, ease: "easeOut", times: [0, 0.6, 1] } }, `${health.status}:${health.checkedAt ?? ""}`)] }) }), _jsxs(TooltipContent, { className: "max-w-xs", children: [_jsx("p", { className: "font-medium", children: style.label }), health.message && _jsx("p", { className: "text-xs opacity-80", children: health.message }), health.checkedAt && (_jsxs("p", { className: "mt-1 text-xs opacity-70", children: [health.source === "scheduler" ? "Verificação automática" : "Teste manual", " em", " ", formatLogTimestamp(health.checkedAt).slice(0, 19), health.latencyMs !== undefined ? ` · ${health.latencyMs} ms` : ""] }))] })] }) }));
}
/** Origem do adaptador da integração: "Biblioteca" (publicado na lib) ou "Próprio" (só do app). */
export function SourceBadge({ source }) {
    return (_jsx("span", { className: cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", source === "library" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"), children: INTEGRATION_SOURCE_LABELS[source] }));
}
