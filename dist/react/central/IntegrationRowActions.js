"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { TableAction } from "../list/TableAction.js";
export const DEBUG_DISABLED_REASON = "Ative o modo debug na integração para acompanhar os logs";
/** "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). */
export function IntegrationRowActions({ integration, onTest, onDebug, size }) {
    return (_jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [_jsx(TableAction, { type: "test", onClick: onTest, size: size }), _jsx(TableAction, { type: "debug", onClick: onDebug, disabled: !integration.debugMode, disabledReason: DEBUG_DISABLED_REASON, size: size })] }));
}
