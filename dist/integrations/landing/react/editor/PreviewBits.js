"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Code2, EyeOff } from "lucide-react";
import { sectionLabel } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
/** Marcações da prévia que só existem no editor (o visitante nunca as vê). */
/** Seção escondida: uma faixa no lugar dela, com "Mostrar". */
export function HiddenSectionBar({ section }) {
    const editor = useLandingEditor();
    return (_jsxs("div", { "data-landing-ui": true, "data-landing-section": section.id, className: "flex items-center justify-between gap-3 border-y border-dashed border-border bg-muted/60 px-6 py-3 text-sm text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-2", children: [_jsx(EyeOff, { "aria-hidden": true, className: "size-4" }), "Se\u00E7\u00E3o escondida: ", sectionLabel(editor.model, section), " (quem visita n\u00E3o a v\u00EA)"] }), editor.canEdit && (_jsx("button", { type: "button", className: "rounded-sm border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted", onClick: () => editor.apply([{ op: "set-section", secao: section.id, campo: "visivel", valor: true }], { label: "Mostrar seção", confirm: true }), children: "Mostrar" }))] }));
}
/** Slot vazio ou com erro: área marcada (só no editor), com o estado escrito. */
export function SlotPlaceholder({ block, error }) {
    const name = String(block.conteudo.nome ?? "Slot");
    return (_jsxs("div", { className: `flex min-h-24 flex-col items-center justify-center gap-1 rounded-sm border-2 border-dashed px-4 py-6 text-center text-sm ${error ? "border-destructive/60 bg-destructive/5 text-destructive" : "border-primary/40 bg-primary/5 text-muted-foreground"}`, children: [_jsx(Code2, { "aria-hidden": true, className: "size-5" }), _jsx("strong", { className: "font-semibold", children: `Slot "${name}" · ${error ? "com erro" : "vazio"}` }), _jsx("span", { children: error ? `Não aparece para quem visita até ser corrigido: ${error}` : 'Não aparece para quem visita. Use "Editar código" para preencher.' })] }));
}
