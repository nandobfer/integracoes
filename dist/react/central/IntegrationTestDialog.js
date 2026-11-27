"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "../ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog.js";
import { useIntegrationName } from "../hooks/useIntegrations.js";
import { formatLogLine } from "../../core/log-format.js";
import { dialogPanelMotion } from "../motion/dialog-panel-motion.js";
import { useIntegrationTestStream } from "../hooks/useIntegrationTestStream.js";
import { IntegrationConsole } from "./IntegrationConsole.js";
/** Linha de terminal para um evento do stream do teste. */
export function formatTestEvent(integrationId, event, name = integrationId) {
    const tag = name.toUpperCase();
    if (event.type === "log") {
        return formatLogLine({ integrationId, level: event.level, message: event.message, ts: event.ts }, { tag });
    }
    return formatLogLine({
        integrationId,
        level: event.ok ? "success" : "error",
        message: event.ok ? `✔ ${event.message}` : `✖ ${event.message}`,
        ts: event.ts,
    }, { tag });
}
export function IntegrationTestDialog({ integrationId, onOpenChange }) {
    return (_jsx(Dialog, { open: integrationId !== null, onOpenChange: onOpenChange, children: _jsx(DialogContent, { className: "max-w-3xl overflow-hidden p-0", children: _jsx(AnimatePresence, { mode: "wait", children: integrationId && _jsx(TestPanel, { integrationId: integrationId }, integrationId) }) }) }));
}
function TestPanel({ integrationId }) {
    const name = useIntegrationName(integrationId);
    const def = { name };
    const consoleRef = useRef(null);
    const [result, setResult] = useState(null);
    const onEvent = useCallback((event) => {
        consoleRef.current?.writeLines([formatTestEvent(integrationId, event, name)]);
        if (event.type === "result")
            setResult(event);
    }, [integrationId, name]);
    const { state, start, cancel } = useIntegrationTestStream(integrationId, onEvent);
    const run = useCallback(() => {
        consoleRef.current?.clear();
        setResult(null);
        void start();
    }, [start]);
    // O teste começa ao abrir o modal; agendado para fora do corpo do efeito.
    useEffect(() => {
        const timer = setTimeout(run, 0);
        return () => {
            clearTimeout(timer);
            cancel();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (_jsxs(motion.div, { ...dialogPanelMotion, className: "flex flex-col gap-4 p-6", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { children: ["Testar conex\u00E3o \u2014 ", def.name] }), _jsx(DialogDescription, { children: "Cada etapa do teste aparece abaixo assim que acontece." })] }), _jsx(IntegrationConsole, { ref: consoleRef, className: "h-[360px]", placeholder: "Iniciando teste..." }), _jsxs("div", { className: "flex min-h-10 items-center justify-between gap-4", children: [_jsx(AnimatePresence, { mode: "wait", initial: false, children: state === "running" ? (_jsxs(motion.p, { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, className: "flex items-center gap-2 text-sm text-muted-foreground", children: [_jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " Testando conex\u00E3o..."] }, "running")) : result ? (_jsxs(motion.p, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0 }, transition: { type: "spring", stiffness: 300, damping: 22 }, className: result.ok
                                ? "flex items-center gap-2 text-sm font-medium text-emerald-600"
                                : "flex items-center gap-2 text-sm font-medium text-destructive", children: [result.ok ? _jsx(CheckCircle2, { className: "h-4 w-4" }) : _jsx(XCircle, { className: "h-4 w-4" }), result.ok ? "Conexão OK" : "Falha na conexão", result.latencyMs > 0 && _jsxs("span", { className: "font-normal text-muted-foreground", children: ["\u00B7 ", result.latencyMs, " ms"] })] }, result.ok ? "ok" : "error")) : (_jsx("span", {}, "empty")) }), _jsxs(Button, { variant: "outline", onClick: run, disabled: state === "running", children: [_jsx(RotateCcw, { className: "mr-2 h-4 w-4" }), "Testar novamente"] })] })] }));
}
