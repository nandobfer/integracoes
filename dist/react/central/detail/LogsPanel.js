"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Bug } from "lucide-react";
import { DebugConsoleCloseButton } from "../DebugConsoleCloseButton.js";
import { DebugLogsPanel } from "../DebugLogsPanel.js";
import { IntegrationDebugConsole } from "../IntegrationDebugConsole.js";
/** Painel lateral de logs da integração (modo debug), sobre o `DebugLogsPanel` compartilhado. */
export function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId, name }) {
    return (_jsx(DebugLogsPanel, { visible: visible, debugHeight: debugHeight, logsCardRef: logsCardRef, panelId: panelId, testId: "integration-debug-panel", children: _jsx(IntegrationDebugConsole, { integrationId: id, className: "flex-1", consoleClassName: "min-h-0 flex-1", maximized: maximized, onMaximizedChange: onMaximizedChange, actions: _jsx(DebugConsoleCloseButton, { onClick: onClose }), title: _jsxs("h2", { className: "flex items-center gap-2 text-base font-semibold", children: [_jsx(Bug, { className: "h-4 w-4 text-amber-600" }), " ", name ? `Logs · ${name}` : "Logs"] }) }) }));
}
