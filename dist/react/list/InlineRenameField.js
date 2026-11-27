"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "../ui/button.js";
import { Input } from "../ui/input.js";
/**
 * Renomear um item em linha. Enter salva e Esc cancela; sem `<form>`, porque as telas de integração já
 * são um formulário (contas do OpenCode, chaves de API dos provedores de IA).
 */
export function InlineRenameField({ defaultValue, label, schema, pending, onSave, onCancel }) {
    const form = useForm({ resolver: zodResolver(z.object({ value: schema })), mode: "onChange", defaultValues: { value: defaultValue } });
    const error = form.formState.errors.value?.message;
    const submit = form.handleSubmit(async ({ value }) => {
        if (await onSave(value))
            onCancel();
    });
    return (_jsxs("div", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Input, { autoFocus: true, "aria-label": label, ...form.register("value"), onKeyDown: (event) => {
                            if (event.key === "Escape") {
                                event.preventDefault();
                                event.stopPropagation();
                                onCancel();
                            }
                            if (event.key !== "Enter")
                                return;
                            event.preventDefault();
                            event.stopPropagation();
                            void submit();
                        } }), _jsxs(Button, { type: "button", size: "sm", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [pending && _jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }), "Salvar"] }), _jsx(Button, { type: "button", size: "sm", variant: "ghost", onClick: onCancel, children: "Cancelar" })] }), error && (_jsx("p", { role: "alert", className: "text-xs text-destructive", children: error }))] }));
}
