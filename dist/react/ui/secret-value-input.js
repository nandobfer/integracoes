"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eraser, Pencil, Undo2 } from "lucide-react";
import { IconAction } from "./icon-action.js";
import { Input } from "./input.js";
import { Textarea } from "./textarea.js";
import { cn } from "../lib/utils.js";
const swap = { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 4 }, transition: { duration: 0.18 } };
/**
 * Campo secreto somente-escrita: o valor salvo nunca é exibido. Só dá para substituir (valor novo)
 * ou limpar; "Desfazer" volta a manter o atual. Usado nos campos privados das integrações e nos
 * headers/variáveis dos MCPs do Agente Opex.
 */
export function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear = true, initiallyEditing = false, multiline = false }) {
    const [editing, setEditing] = useState(initiallyEditing);
    const mode = action?.action === "clear" ? "clear" : editing || action?.action === "set" ? "set" : "keep";
    const reset = () => {
        setEditing(false);
        onChange(undefined);
    };
    return (_jsx(AnimatePresence, { mode: "wait", initial: false, children: mode === "set" ? (_jsxs(motion.div, { ...swap, className: "flex gap-2", children: [multiline ? (_jsx(Textarea, { id: id, vim: false, autoComplete: "off", spellCheck: false, autoFocus: !initiallyEditing, rows: 5, className: "font-mono text-xs [-webkit-text-security:disc]", placeholder: `Cole ${label.toLowerCase()}`, value: action?.action === "set" ? action.value : "", onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : undefined), disabled: disabled })) : (_jsx(Input, { id: id, type: "password", autoComplete: "new-password", autoFocus: !initiallyEditing, placeholder: `Novo valor para ${label.toLowerCase()}`, value: action?.action === "set" ? action.value : "", onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : undefined), disabled: disabled })), !initiallyEditing && _jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset, className: "h-10 w-10" })] }, "set")) : (_jsxs(motion.div, { ...swap, className: cn("flex h-10 items-center justify-between gap-2 rounded-md border px-3", mode === "clear" ? "border-destructive/40 bg-destructive/5" : "bg-muted/40"), children: [_jsx("span", { className: "flex items-center gap-2 text-sm", children: mode === "clear" ? (_jsx("span", { className: "text-destructive", children: "Ser\u00E1 removido ao salvar" })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: cn(configured ? "text-foreground" : "text-muted-foreground"), children: statusLabel }), configured && _jsx("span", { className: "tracking-widest text-muted-foreground", children: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" })] })) }), _jsx("span", { className: "-mr-2 flex items-center", children: mode === "clear" ? (_jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset })) : (_jsxs(_Fragment, { children: [_jsx(IconAction, { label: configured ? "Substituir" : "Definir", icon: Pencil, disabledReason: editBlockedReason ?? (disabled ? "Indisponível" : null), onClick: () => setEditing(true) }), configured && allowClear && _jsx(IconAction, { label: "Limpar", icon: Eraser, tone: "danger", disabledReason: disabled ? "Indisponível" : null, onClick: () => onChange({ action: "clear" }) })] })) })] }, mode)) }));
}
