"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { IntegrationDebugDialog } from "./IntegrationDebugDialog.js";
import { IntegrationTestDialog } from "./IntegrationTestDialog.js";
/** Integração com o diálogo de teste ou de debug aberto. */
export function useIntegrationActionDialogs() {
    const [testing, setTesting] = useState(null);
    const [debugging, setDebugging] = useState(null);
    return { testing, debugging, openTest: setTesting, openDebug: setDebugging, closeTest: () => setTesting(null), closeDebug: () => setDebugging(null) };
}
/** Diálogos "Testar conexão" e "Logs de debug" (lista de `/integracoes` e submenu da sidebar). */
export function IntegrationActionDialogs({ state }) {
    return (_jsxs(_Fragment, { children: [_jsx(IntegrationTestDialog, { integrationId: state.testing, onOpenChange: (open) => !open && state.closeTest() }), _jsx(IntegrationDebugDialog, { integrationId: state.debugging, onOpenChange: (open) => !open && state.closeDebug() })] }));
}
