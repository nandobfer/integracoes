"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { Button } from "../../../../../react/ui/button.js";
import { LANDING_AI_MAX_ATTACHMENTS } from "../../../editor-contract.js";
import { landingEditorApi } from "../api.js";
export const LANDING_ATTACHMENT_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,text/markdown,text/csv,.md,.csv,.txt,.docx,.odt";
export function Attachments({ value, onChange, disabled }) {
    const id = useId();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const full = value.length >= LANDING_AI_MAX_ATTACHMENTS;
    const upload = async (files) => {
        if (!files?.length)
            return;
        setError(null);
        const room = LANDING_AI_MAX_ATTACHMENTS - value.length;
        if (files.length > room) {
            setError(`Envie no máximo ${LANDING_AI_MAX_ATTACHMENTS} anexos por pedido.`);
            return;
        }
        setBusy(true);
        const added = [];
        try {
            for (const file of Array.from(files)) {
                const result = await landingEditorApi.upload(file, "anexo");
                added.push({ id: result.id, nome: result.nome });
            }
        }
        catch (failure) {
            setError(apiErrorMessage(failure, "Não foi possível enviar o anexo."));
        }
        finally {
            setBusy(false);
            if (added.length)
                onChange([...value, ...added]);
        }
    };
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [value.length > 0 && (_jsx("ul", { className: "flex flex-wrap gap-1.5", "aria-label": "Anexos", children: value.map((file) => (_jsxs("li", { className: "inline-flex max-w-full items-center gap-1 rounded-md border bg-muted/50 px-2 py-0.5 text-xs", children: [_jsx(Paperclip, { "aria-hidden": true, className: "size-3 shrink-0" }), _jsx("span", { className: "truncate", children: file.nome }), _jsx("button", { type: "button", className: "rounded-sm hover:text-destructive", "aria-label": `Remover ${file.nome}`, disabled: disabled, onClick: () => onChange(value.filter((item) => item.id !== file.id)), children: _jsx(X, { "aria-hidden": true, className: "size-3" }) })] }, file.id))) })), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: disabled || busy || full, onClick: () => document.getElementById(id)?.click(), "aria-describedby": `${id}-info`, children: [_jsx(Paperclip, { "aria-hidden": true }), busy ? "Enviando…" : "Anexar"] }), _jsx("input", { id: id, type: "file", multiple: true, accept: LANDING_ATTACHMENT_ACCEPT, className: "sr-only", tabIndex: -1, "aria-label": "Anexar arquivos", onChange: (event) => {
                            void upload(event.target.files);
                            event.target.value = "";
                        } }), _jsx("span", { id: `${id}-info`, className: `text-xs ${error ? "text-destructive" : "text-muted-foreground"}`, role: error ? "alert" : undefined, children: error ?? (full ? "Limite de 5 anexos." : "Imagem, PDF, texto, DOCX ou ODT") })] })] }));
}
