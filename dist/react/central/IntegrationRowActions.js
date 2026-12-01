"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { INTEGRATION_UNTESTED_MESSAGE } from "../../core/dto.js";
import { TableAction } from "../list/TableAction.js";
/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export function IntegrationRowActions({ onTest, onDebug, size, canTest = true, canLogs = true, testable = true }) {
    if (!canTest && !canLogs)
        return null;
    return (_jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [canTest && _jsx(TableAction, { type: "test", onClick: onTest, size: size, disabled: !testable, disabledReason: testable ? undefined : INTEGRATION_UNTESTED_MESSAGE }), canLogs && _jsx(TableAction, { type: "debug", onClick: onDebug, size: size })] }));
}
