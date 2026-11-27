"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { KeyRound } from "lucide-react";
import { Input } from "../../ui/input.js";
import { Label } from "../../ui/label.js";
/**
 * Token informado no explorador quando o adaptador não injeta credencial (API interna): vai como
 * `Authorization: Bearer …` só nas chamadas desta tela e nunca é salvo.
 */
export function ClientTokenField({ value, onChange }) {
    return (_jsxs("div", { className: "space-y-1", children: [_jsxs(Label, { htmlFor: "explorer-client-token", className: "flex items-center gap-1.5 text-xs font-semibold", children: [_jsx(KeyRound, { className: "h-3.5 w-3.5 text-primary", "aria-hidden": true }), " Token de sistema (Authorization: Bearer)"] }), _jsx(Input, { id: "explorer-client-token", type: "password", autoComplete: "off", value: value, onChange: (event) => onChange(event.target.value), placeholder: "mt_sys_\u2026", className: "font-mono text-xs" })] }));
}
