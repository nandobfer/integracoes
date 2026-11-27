"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { DialogClose, DialogDescription, DialogTitle } from "../ui/dialog.js";
import { useIntegrationName } from "../hooks/useIntegrations.js";
import { DebugConsoleCloseButton } from "./DebugConsoleCloseButton.js";
import { DebugLogsDialog } from "./DebugLogsDialog.js";
import { IntegrationDebugConsole } from "./IntegrationDebugConsole.js";
/**
 * Barra: título à esquerda; "Tempo real" → Testar → Atualizar → Fechar à direita, no mesmo
 * alinhamento (modal compartilhado `DebugLogsDialog`). Sem Maximizar (só no formulário da integração).
 */
export function IntegrationDebugDialog({ integrationId, onOpenChange }) {
    return (_jsx(DebugLogsDialog, { openKey: integrationId, onOpenChange: onOpenChange, children: integrationId && (_jsx(IntegrationDebugConsole, { integrationId: integrationId, consoleClassName: "h-[60vh]", title: _jsx(IntegrationDebugTitle, { integrationId: integrationId }), description: _jsx(DialogDescription, { children: "Chamadas, eventos e etapas da integra\u00E7\u00E3o, iguais aos do console do servidor." }), actions: _jsx(DialogClose, { asChild: true, children: _jsx(DebugConsoleCloseButton, {}) }) })) }));
}
function IntegrationDebugTitle({ integrationId }) {
    return _jsxs(DialogTitle, { children: ["Logs \u2014 ", useIntegrationName(integrationId)] });
}
