"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Copy, Eraser, Eye, EyeOff, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { IconAction } from "./icon-action.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "./tooltip.js";
import { Input } from "./input.js";
import { Textarea } from "./textarea.js";
import { cn } from "../lib/utils.js";
const swap = {
    initial: { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 4 },
    transition: { duration: 0.18 },
};
/** O clique terminou uma seleção de texto (ex.: copiar o valor revelado): não abre a edição. */
function selectingText() {
    const selection = typeof window === "undefined" ? null : window.getSelection();
    return Boolean(selection && !selection.isCollapsed && selection.toString().length > 0);
}
/**
 * Campo secreto: o valor salvo fica mascarado. Clicar em qualquer ponto do campo (ou Enter/Espaço com ele em foco)
 * abre a edição (valor novo, sem mostrar o antigo) — não há botão de editar à parte. Com a edição bloqueada, o próprio
 * campo explica o motivo (dica e `aria-disabled`); "Limpar" remove e "Desfazer" volta a manter o atual. Com `onReveal`, o olho mostra e oculta o
 * valor salvo. Usado nos campos privados das integrações e nos headers/variáveis dos MCPs do Agente Opex.
 */
export function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear = true, initiallyEditing = false, multiline = false, onReveal, }) {
    const [editing, setEditing] = useState(initiallyEditing);
    const [revealed, setRevealed] = useState(null);
    const [revealing, setRevealing] = useState(false);
    const [revealError, setRevealError] = useState(null);
    const mode = action?.action === "clear"
        ? "clear"
        : editing || action?.action === "set"
            ? "set"
            : "keep";
    const canEdit = !disabled && !editBlockedReason;
    const canReveal = Boolean(onReveal) && configured && mode === "keep";
    // Aba do navegador escondida: o valor revelado volta a ficar mascarado.
    useEffect(() => {
        if (revealed === null)
            return;
        const hide = () => document.visibilityState === "hidden" && setRevealed(null);
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [revealed]);
    const reset = () => {
        setEditing(false);
        onChange(undefined);
    };
    const startEditing = () => {
        if (!canEdit)
            return;
        setRevealed(null);
        setRevealError(null);
        setEditing(true);
    };
    const toggleReveal = async () => {
        if (revealed !== null)
            return setRevealed(null);
        if (!onReveal)
            return;
        setRevealing(true);
        setRevealError(null);
        try {
            setRevealed(await onReveal());
        }
        catch (error) {
            const message = error?.response?.data?.error;
            setRevealError(typeof message === "string" && message
                ? message
                : "Não foi possível exibir o valor salvo. Tente novamente.");
        }
        finally {
            setRevealing(false);
        }
    };
    const copy = async () => {
        if (revealed === null)
            return;
        try {
            await navigator.clipboard.writeText(revealed);
            toast.success(`${label} copiado`);
        }
        catch {
            toast.error("Não foi possível copiar");
        }
    };
    const onBoxClick = (event) => {
        if (mode !== "keep" || event.defaultPrevented || selectingText())
            return;
        startEditing();
    };
    const onBoxKeyDown = (event) => {
        if (mode !== "keep" || event.target !== event.currentTarget)
            return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            startEditing();
        }
    };
    const editable = mode === "keep" && canEdit;
    /** Motivo da edição bloqueada, mostrado na dica do campo (antes ficava no botão de editar). */
    const blockedReason = mode === "keep" && !canEdit ? (editBlockedReason ?? "Indisponível") : null;
    return (_jsxs("div", { className: "space-y-1", children: [_jsx(AnimatePresence, { mode: "wait", initial: false, children: mode === "set" ? (_jsxs(motion.div, { ...swap, className: "flex gap-2", children: [multiline ? (_jsx(Textarea, { id: id, vim: false, autoComplete: "off", spellCheck: false, autoFocus: !initiallyEditing, rows: 5, className: "font-mono text-xs [-webkit-text-security:disc]", placeholder: `Cole ${label.toLowerCase()}`, value: action?.action === "set" ? action.value : "", onFocus: (event) => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length), onChange: (event) => onChange(event.target.value
                                ? { action: "set", value: event.target.value }
                                : undefined), disabled: disabled })) : (_jsx(Input, { id: id, type: "password", autoComplete: "new-password", autoFocus: !initiallyEditing, placeholder: `Novo valor para ${label.toLowerCase()}`, value: action?.action === "set" ? action.value : "", onFocus: (event) => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length), onChange: (event) => onChange(event.target.value
                                ? { action: "set", value: event.target.value }
                                : undefined), disabled: disabled })), !initiallyEditing && (_jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset, className: "h-10 w-10" }))] }, "set")) : (
                // A dica do campo explica a edição bloqueada (o motivo também fica no `aria-describedby`).
                _jsx(TooltipProvider, { delayDuration: 200, children: _jsxs(Tooltip, { open: blockedReason ? undefined : false, children: [_jsx(TooltipTrigger, { asChild: true, children: _jsxs(motion.div, { ...swap, id: mode === "keep" ? id : undefined, role: mode === "keep" ? "button" : undefined, tabIndex: mode === "keep" ? 0 : undefined, "aria-label": mode === "keep"
                                        ? `${configured ? "Substituir" : "Definir"} ${label.toLowerCase()}`
                                        : undefined, "aria-disabled": blockedReason ? true : undefined, "aria-describedby": blockedReason ? `${id}-blocked` : undefined, onClick: editable ? onBoxClick : undefined, onKeyDown: editable ? onBoxKeyDown : undefined, className: cn("flex min-h-10 items-center justify-between gap-2 rounded-md border px-3", mode === "clear"
                                        ? "border-destructive/40 bg-destructive/5"
                                        : "bg-muted/40", editable &&
                                        "cursor-pointer transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", blockedReason &&
                                        "cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"), children: [_jsx("span", { className: "flex min-w-0 items-center gap-2 py-2 text-sm", children: mode === "clear" ? (_jsx("span", { className: "text-destructive", children: "Ser\u00E1 removido ao salvar" })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: cn("shrink-0", configured
                                                            ? "text-foreground"
                                                            : "text-muted-foreground"), children: statusLabel }), configured &&
                                                        (revealed !== null ? (_jsx("span", { className: "min-w-0 cursor-auto select-text break-all font-mono text-xs", "data-revealed-secret": true, onClick: (event) => event.stopPropagation(), children: revealed })) : (_jsx("span", { className: "tracking-widest text-muted-foreground", children: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" })))] })) }), _jsx("span", { className: "-mr-2 flex shrink-0 items-center", children: mode === "clear" ? (_jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset })) : (_jsxs(_Fragment, { children: [canReveal && (_jsx(IconAction, { label: revealed !== null ? "Ocultar" : "Visualizar", icon: revealed !== null ? EyeOff : Eye, busy: revealing, onClick: () => void toggleReveal() })), revealed !== null && (_jsx(IconAction, { label: "Copiar", icon: Copy, onClick: () => void copy() })), configured && allowClear && (_jsx(IconAction, { label: "Limpar", icon: Eraser, tone: "danger", disabledReason: disabled ? "Indisponível" : null, onClick: () => onChange({ action: "clear" }) }))] })) }), blockedReason && (_jsx("span", { id: `${id}-blocked`, className: "sr-only", children: blockedReason }))] }) }), blockedReason && (_jsx(TooltipContent, { className: "max-w-64 text-xs", children: blockedReason }))] }) }, mode)) }), _jsx(AnimatePresence, { initial: false, children: revealError && mode === "keep" && (_jsxs(motion.p, { role: "alert", initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "flex items-center gap-1 text-xs text-destructive", children: [_jsx(AlertTriangle, { className: "h-3.5 w-3.5 shrink-0", "aria-hidden": true }), " ", revealError] }, "reveal-error")) })] }));
}
