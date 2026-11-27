"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2, Save, Undo2 } from "lucide-react";
import { Button } from "../../ui/button.js";
/** Rodapé do formulário: desfazer e salvar. */
export function DetailActions({ dirty, pending, onUndo }) {
    return (_jsxs("div", { className: "flex justify-end gap-2 border-t border-gray-200 pt-6 dark:border-gray-700", children: [_jsxs(Button, { type: "button", variant: "outline", onClick: onUndo, disabled: !dirty || pending, children: [_jsx(Undo2, { className: "mr-2 h-4 w-4" }), " Desfazer"] }), _jsxs(Button, { type: "submit", disabled: !dirty || pending, children: [pending ? _jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : _jsx(Save, { className: "mr-2 h-4 w-4" }), "Salvar"] })] }));
}
