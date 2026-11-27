"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { DebugToggleIconButton } from "../DebugToggleIconButton.js";
import { useIntegrationDebugToggle } from "./debug-toggle-context.js";
/** Botão do título que abre/fecha os logs do modo debug (só com o modo debug salvo). */
export function DebugToggleButton() {
    const debug = useIntegrationDebugToggle();
    return _jsx(DebugToggleIconButton, { visible: !!debug?.available, open: !!debug?.open, onToggle: () => debug?.toggle(), panelId: debug?.panelId ?? "" });
}
