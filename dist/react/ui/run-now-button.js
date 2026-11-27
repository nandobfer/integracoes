"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2, Play } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./alert-dialog.js";
import { Button } from "./button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";
import { cn } from "../lib/utils.js";
/**
 * "Executar agora" (extraído das Rotinas, OPE-117): botão secundário com spinner enquanto roda e, quando
 * bloqueado, o motivo num tooltip (o botão desabilitado não recebe ponteiro: o tooltip fica no wrapper).
 * Fundo do card (`bg-transparent`), nunca o fundo escuro do `outline`, para não competir com Salvar.
 */
export function RunNowButton({ label, blockReason, pending, onClick, text = "Executar agora", icon: Icon = Play, className, }) {
    const button = (_jsxs(Button, { type: "button", variant: "outline", size: "sm", className: cn("h-8 bg-transparent", className), onClick: onClick, disabled: pending || blockReason !== null, "aria-label": `${text}: ${label}`, children: [pending ? _jsx(Loader2, { className: "mr-1.5 h-3.5 w-3.5 animate-spin", "aria-hidden": true }) : _jsx(Icon, { className: "mr-1.5 h-3.5 w-3.5", "aria-hidden": true }), text] }));
    if (!blockReason || pending)
        return button;
    return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx("span", { tabIndex: 0, className: "inline-flex", "data-testid": "run-now-blocked", children: button }) }), _jsx(TooltipContent, { children: blockReason })] }) }));
}
/** Confirmação explícita do "Executar agora", com o escopo da execução no texto. */
export function RunNowDialog({ open, onOpenChange, title, description, confirmLabel = "Executar agora", onConfirm, extraAction, children, }) {
    return (_jsx(AlertDialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: title }), _jsx(AlertDialogDescription, { children: description })] }), children, _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), extraAction ? _jsx(AlertDialogAction, { onClick: extraAction.onClick, children: extraAction.label }) : _jsx(AlertDialogAction, { onClick: onConfirm, children: confirmLabel })] })] }) }));
}
