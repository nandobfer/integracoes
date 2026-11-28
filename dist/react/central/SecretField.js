"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle, KeyRound } from "lucide-react";
import { Label } from "../ui/label.js";
import { SecretValueInput } from "../ui/secret-value-input.js";
const SOURCE_LABEL = {
    db: "Configurado",
    env: "Configurado no .env",
    none: "Não configurado",
};
/**
 * Campo privado: o valor salvo fica mascarado. Quem edita substitui (novo valor, clicando no campo) ou limpa;
 * "Desfazer" volta a manter o atual. Com `onReveal`, o olho mostra o valor salvo (buscado na hora, auditado).
 */
export function SecretField({ field, state, action, onChange, disabled, encryptionAvailable, onReveal }) {
    const inputId = `secret-${field.key}`;
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsxs(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [_jsx(KeyRound, { className: "h-3.5 w-3.5 text-muted-foreground" }), field.label, field.required && _jsx("span", { className: "text-destructive", children: "*" })] }), _jsx(SecretValueInput, { id: inputId, label: field.label, configured: state.configured, statusLabel: SOURCE_LABEL[state.source], action: action, onChange: onChange, disabled: disabled, editBlockedReason: encryptionAvailable ? null : "Chave de criptografia ausente no servidor", multiline: field.multiline, onReveal: state.configured && !state.unreadable && !field.keyRing ? onReveal : undefined }), state.unreadable && (_jsxs("p", { className: "flex items-center gap-1 text-xs text-amber-600", children: [_jsx(AlertTriangle, { className: "h-3.5 w-3.5" }), " O valor salvo n\u00E3o p\u00F4de ser lido com a chave atual; defina-o novamente."] })), field.description && _jsx("p", { className: "text-xs text-muted-foreground", children: field.description })] }));
}
