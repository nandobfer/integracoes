"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, KeyRound, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../ui/alert-dialog.js";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { IconAction } from "./IconAction.js";
/** 32 bytes aleatórios em hexadecimal (64 caracteres) — mesmo formato de `openssl rand -hex 32`. */
export function generateApiToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
/**
 * Token visível (entregue a clientes) com ações Copiar e Gerar novo token. O novo token só
 * passa a valer ao salvar o formulário.
 */
export function TokenField({ field, value, onChange, disabled, hasSavedValue }) {
    const inputId = `field-${field.key}`;
    const [copied, setCopied] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            toast.success("Token copiado");
            setTimeout(() => setCopied(false), 1500);
        }
        catch {
            toast.error("Não foi possível copiar o token");
        }
    };
    const regenerate = () => {
        onChange(generateApiToken());
        setConfirming(false);
        toast.info("Novo token gerado. Salve para aplicar.");
    };
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsxs(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [_jsx(KeyRound, { className: "h-3.5 w-3.5 text-muted-foreground" }), field.label, field.required && _jsx("span", { className: "text-destructive", children: "*" })] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Input, { id: inputId, value: value, onChange: (event) => onChange(event.target.value), disabled: disabled, spellCheck: false, autoComplete: "off", className: "font-mono text-xs" }), _jsx(IconAction, { label: "Copiar", className: "h-10 w-10", onClick: () => void copy(), disabled: !value, icon: _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsx(motion.span, { initial: { scale: 0.6, opacity: 0 }, animate: { scale: 1, opacity: 1 }, exit: { scale: 0.6, opacity: 0 }, transition: { duration: 0.15 }, className: "inline-flex", children: copied ? _jsx(Check, { className: "h-4 w-4 text-emerald-600" }) : _jsx(Copy, { className: "h-4 w-4" }) }, copied ? "ok" : "copy") }) }), _jsx(IconAction, { label: "Gerar novo token", className: "h-10 w-10", onClick: () => (hasSavedValue ? setConfirming(true) : regenerate()), disabled: disabled, icon: _jsx(RefreshCcw, { className: "h-4 w-4" }) })] }), field.description && _jsx("p", { className: "text-xs text-muted-foreground", children: field.description }), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Gerar novo token?" }), _jsx(AlertDialogDescription, { children: "Ao salvar, o token atual deixa de funcionar e os clientes que o usam precisar\u00E3o receber o novo." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: regenerate, children: "Gerar novo token" })] })] }) })] }));
}
