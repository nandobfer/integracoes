"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PlugZap } from "lucide-react";
import { Button } from "../ui/button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { useIntegrationName } from "../hooks/useIntegrations.js";
import { useIntegrationDebugLogs } from "../hooks/useIntegrationDebugLogs.js";
import { useIntegrationTestStream } from "../hooks/useIntegrationTestStream.js";
import { DebugLogConsole, useDebugTerminal } from "./DebugLogConsole.js";
export { RealtimeIndicator } from "./RealtimeIndicator.js";
/** Espera a gravação em lote dos últimos eventos de debug antes de buscar sem Pusher. */
export const TEST_REFRESH_DELAY_MS = 800;
/**
 * Terminal com os logs de debug da integração (`DebugLogConsole` + a fonte da integração). Barra
 * superior: título à esquerda; à direita, o indicador de tempo real, Testar conexão e Atualizar
 * (busca os eventos gravados desde o último recebido — funciona com ou sem Pusher).
 *
 * O teste roda no próprio terminal, sem modal: com o debug ligado, cada etapa do teste já é
 * gravada como evento de debug (`[teste] ...`), então as linhas chegam pelo mesmo fluxo dos
 * demais eventos. Os eventos do stream são ignorados aqui para não duplicar; ao terminar,
 * busca o que faltar (sem Pusher é a única via).
 */
export function IntegrationDebugConsole({ integrationId, title, description, actions, className, consoleClassName, maximized = false, onMaximizedChange, scope, onTest }) {
    const name = useIntegrationName(integrationId);
    const terminal = useDebugTerminal(name);
    const logs = useIntegrationDebugLogs(integrationId, { enabled: true, onLines: terminal.onLines, scope });
    const refreshRef = useRef(logs.refresh);
    useEffect(() => {
        refreshRef.current = logs.refresh;
    });
    const refreshTimer = useRef(null);
    useEffect(() => () => {
        if (refreshTimer.current)
            clearTimeout(refreshTimer.current);
    }, []);
    const ignoreStreamEvent = useCallback(() => { }, []);
    const { state: testState, start: startTest } = useIntegrationTestStream(integrationId, ignoreStreamEvent);
    const [customTesting, setCustomTesting] = useState(false);
    const testing = testState === "running" || customTesting;
    const runTest = useCallback(async () => {
        if (onTest) {
            setCustomTesting(true);
            await onTest().catch(() => undefined);
            setCustomTesting(false);
        }
        else {
            await startTest();
        }
        if (refreshTimer.current)
            clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => void refreshRef.current(), TEST_REFRESH_DELAY_MS);
    }, [onTest, startTest]);
    return (_jsx(DebugLogConsole, { terminal: terminal, logs: logs, title: title, description: description, actions: actions, className: className, consoleClassName: consoleClassName, maximized: maximized, onMaximizedChange: onMaximizedChange, extraActions: _jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void runTest(), disabled: testing, "aria-label": "Testar conex\u00E3o", children: _jsx(motion.span, { className: "flex", animate: testing ? { rotate: 360 } : { rotate: 0 }, transition: testing ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0.2 }, children: _jsx(PlugZap, { className: "h-4 w-4" }) }) }) }), _jsx(TooltipContent, { children: testing ? "Testando conexão..." : "Testar conexão" })] }) }) }));
}
