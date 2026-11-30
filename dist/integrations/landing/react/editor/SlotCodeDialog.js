"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useState } from "react";
import { AlertTriangle, Code2 } from "lucide-react";
import { Button } from "../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../react/ui/dialog.js";
import { Input } from "../../../../react/ui/input.js";
import { Label } from "../../../../react/ui/label.js";
import { Textarea } from "../../../../react/ui/textarea.js";
import { htmlClassNames } from "../../document/classes.js";
import { LANDING_SLOT_HTML_MAX } from "../../document/library.js";
import { emptyResponsive, emptyTextStyle } from "../../document/tokens.js";
import { findBlock } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
/**
 * "Editar código" de um slot: HTML com classes do Tailwind numa caixa monoespaçada. O servidor sanitiza ao salvar e
 * recusa o que for proibido (script, on…, iframe, javascript:…), com o motivo; classes que não geram estilo aparecem
 * como aviso (a prévia recompila o CSS sozinha).
 */
export function SlotCodeDialog({ blockId, onClose }) {
    const editor = useLandingEditor();
    const found = blockId ? findBlock(editor.doc, blockId) : null;
    const nameId = useId();
    const codeId = useId();
    const [nome, setNome] = useState("");
    const [html, setHtml] = useState("");
    useEffect(() => {
        if (found) {
            setNome(String(found.block.conteudo.nome ?? ""));
            setHtml(String(found.block.conteudo.html ?? ""));
        }
        // Só ao abrir: depois o texto é da pessoa.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [blockId]);
    const invalid = htmlClassNames(html).filter((name) => editor.invalidClasses.includes(name));
    const save = () => {
        if (!found)
            return;
        const ok = editor.apply([
            { op: "set-field", bloco: found.block.id, campo: "nome", valor: nome.trim() || "Slot" },
            { op: "set-field", bloco: found.block.id, campo: "html", valor: html },
        ], { label: "Editar código do slot", confirm: true });
        if (ok)
            onClose();
    };
    return (_jsx(Dialog, { open: Boolean(found), onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Code2, { "aria-hidden": true, className: "size-5" }), "Editar c\u00F3digo"] }), _jsx(DialogDescription, { children: "HTML com classes do Tailwind, desenhado no servidor (os buscadores leem). Scripts, eventos (on\u2026), iframes e links javascript: n\u00E3o s\u00E3o aceitos." })] }), _jsxs("div", { className: "flex flex-col gap-3", children: [_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: nameId, children: "Nome do slot" }), _jsx(Input, { id: nameId, value: nome, maxLength: 60, onChange: (event) => setNome(event.target.value) })] }), _jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: codeId, children: "C\u00F3digo" }), _jsx(Textarea, { id: codeId, value: html, rows: 16, spellCheck: false, maxLength: LANDING_SLOT_HTML_MAX, className: "font-mono text-xs", "aria-describedby": `${codeId}-info`, onChange: (event) => setHtml(event.target.value) }), _jsxs("p", { id: `${codeId}-info`, className: "flex justify-between gap-2 text-xs text-muted-foreground", children: [_jsx("span", { children: "Vazio: o slot n\u00E3o aparece para quem visita." }), _jsxs("span", { className: "tabular-nums", children: [html.length, "/", LANDING_SLOT_HTML_MAX] })] })] }), invalid.length > 0 && (_jsxs("p", { role: "status", className: "flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-xs", children: [_jsx(AlertTriangle, { "aria-hidden": true, className: "mt-0.5 size-3.5 shrink-0" }), _jsxs("span", { children: ["Classes que n\u00E3o geram estilo: ", invalid.join(" "), ". Confira a escrita."] })] }))] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "outline", onClick: onClose, children: "Cancelar" }), _jsx(Button, { type: "button", onClick: save, children: "Salvar c\u00F3digo" })] })] }) }));
}
/** HTML do bloco como está desenhado na prévia, sem a marcação do editor (ponto de partida do slot). */
export function renderedBlockHtml(blockId) {
    const frame = document.querySelector('[data-testid="landing-preview-frame"]');
    const wrapper = frame?.contentDocument?.querySelector(`[data-landing-block="${CSS.escape(blockId)}"]`);
    if (!wrapper)
        return "";
    const clone = wrapper.cloneNode(true);
    for (const element of [clone, ...clone.querySelectorAll("*")]) {
        for (const attribute of [...element.attributes])
            if (attribute.name.startsWith("data-landing") || attribute.name === "contenteditable" || attribute.name.startsWith("data-state") || attribute.name === "style")
                element.removeAttribute(attribute.name);
    }
    return clone.innerHTML.trim();
}
/** Slot com o HTML atual do bloco (mesmo id e lugar). */
export function blockAsSlot(block, html) {
    return { id: block.id, tipo: "slot", origem: block.origem === "ia" ? "ia" : "pessoa", conteudo: { nome: "Slot editável", html }, estilo: emptyTextStyle(), espacamento: block.espacamento, colunas: block.colunas ?? emptyResponsive() };
}
