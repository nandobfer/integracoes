"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { ArrowDown, ArrowUp, Code2, Sparkles, Copy, Eye, EyeOff, Paintbrush, Pencil, Trash2, Wind } from "lucide-react";
import { blockAsSlot, renderedBlockHtml, SlotCodeDialog } from "./SlotCodeDialog.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../../../react/ui/dropdown-menu.js";
import { duplicateLandingBlock } from "../../document/factory.js";
import { blockAllowedIn, countSessionBlocks, findBlock, findSection, LANDING_NO_SESSION_WARNING, sectionLabel, sectionMovable, sectionRemovable } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { blockHasContent, firstTextField, targetLabel } from "./fields.js";
export function ElementMenu({ target, onClose, onAskAi }) {
    const editor = useLandingEditor();
    const [confirm, setConfirm] = useState(null);
    const [code, setCode] = useState(null);
    const doc = editor.doc;
    const block = target?.blockId ? findBlock(doc, target.blockId) : null;
    const section = target?.sectionId ? findSection(doc, target.sectionId) : null;
    const run = (ops, label) => editor.apply(ops, { label, confirm: true });
    const items = [];
    const lockedIn = (ids) => ids.map((id) => editor.lockedBy(id)).find(Boolean) ?? null;
    if (block && editor.lockedBy(block.block.id)) {
        items.push(_jsx("p", { className: "max-w-64 px-2 py-1.5 text-xs text-muted-foreground", children: `${editor.lockedBy(block.block.id)} está editando este elemento. As ações voltam quando a edição terminar.` }, "travado"));
    }
    else if (block) {
        const type = editor.model.blocos[block.block.tipo];
        const text = firstTextField(editor.model, block.block);
        const sameSection = block.section.blocos;
        items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                editor.select({ kind: "block", id: block.block.id });
                editor.setPanelTab("elemento");
                if (text && !type?.somenteLeitura)
                    editor.startEditing(block.block.id, text);
            }, children: [_jsx(Pencil, { "aria-hidden": true }), "Editar"] }, "editar"));
        if (onAskAi && editor.abilities.ia && !type?.somenteLeitura && target)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => onAskAi(block.block.id, target.point), children: [_jsx(Sparkles, { "aria-hidden": true }), "Pedir para a IA alterar este elemento"] }, "ia"));
        if (block.block.tipo === "slot")
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => setCode(block.block.id), children: [_jsx(Code2, { "aria-hidden": true }), "Editar c\u00F3digo"] }, "codigo"));
        else if (!type?.somenteLeitura && !type?.sessao && blockAllowedIn(editor.model, block.section.tipo, "slot"))
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                    const slot = blockAsSlot(block.block, renderedBlockHtml(block.block.id));
                    if (run([{ op: "replace-block", bloco: slot }], "Transformar em slot editável"))
                        setCode(block.block.id);
                }, children: [_jsx(Code2, { "aria-hidden": true }), "Transformar em slot edit\u00E1vel"] }, "slot"));
        if (type?.estilo)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                    editor.select({ kind: "block", id: block.block.id });
                    editor.setPanelTab("estilo");
                }, children: [_jsx(Paintbrush, { "aria-hidden": true }), "Estilo do texto"] }, "estilo"));
        if (editor.model.movimentos)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                    editor.select({ kind: "block", id: block.block.id });
                    editor.setPanelTab("movimento");
                }, children: [_jsx(Wind, { "aria-hidden": true }), "Movimento\u2026"] }, "movimento"));
        items.push(_jsx(DropdownMenuSeparator, {}, "sep1"));
        items.push(_jsxs(DropdownMenuItem, { disabled: block.blockIndex === 0, onSelect: () => run([{ op: "move-block", bloco: block.block.id, secao: block.section.id, indice: block.blockIndex - 1 }], "Mover para cima"), children: [_jsx(ArrowUp, { "aria-hidden": true }), "Mover para cima"] }, "subir"), _jsxs(DropdownMenuItem, { disabled: block.blockIndex === sameSection.length - 1, onSelect: () => run([{ op: "move-block", bloco: block.block.id, secao: block.section.id, indice: block.blockIndex + 1 }], "Mover para baixo"), children: [_jsx(ArrowDown, { "aria-hidden": true }), "Mover para baixo"] }, "descer"));
        if (blockAllowedIn(editor.model, block.section.tipo, block.block.tipo) && !type?.somenteLeitura && !type?.unico)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => run([{ op: "insert-block", secao: block.section.id, indice: block.blockIndex + 1, bloco: duplicateLandingBlock(block.block) }], "Duplicar"), children: [_jsx(Copy, { "aria-hidden": true }), "Duplicar"] }, "duplicar"));
        items.push(_jsx(DropdownMenuSeparator, {}, "sep2"));
        items.push(_jsxs(DropdownMenuItem, { className: "text-destructive focus:text-destructive", onSelect: () => {
                const ops = [{ op: "remove-block", bloco: block.block.id }];
                const lastSession = type?.sessao && countSessionBlocks(editor.model, doc) === 1;
                if (blockHasContent(block.block) || lastSession)
                    setConfirm({
                        title: "Remover o elemento?",
                        description: `${targetLabel(editor.model, doc, block.block.id)} sai do rascunho. Dá para desfazer (Ctrl+Z) enquanto o editor estiver aberto.${lastSession ? ` ${LANDING_NO_SESSION_WARNING}` : ""}`,
                        ops,
                        label: "Remover elemento",
                    });
                else
                    run(ops, "Remover elemento");
            }, children: [_jsx(Trash2, { "aria-hidden": true }), "Remover"] }, "remover"));
    }
    else if (section) {
        const type = editor.model.secoes[section.section.tipo];
        const movable = sectionMovable(editor.model, section.section);
        const neighbor = (delta) => {
            const other = doc.secoes[section.index + delta];
            return Boolean(other) && sectionMovable(editor.model, other);
        };
        const name = sectionLabel(editor.model, section.section);
        const sectionLock = lockedIn(section.section.blocos.map((item) => item.id));
        items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                editor.select({ kind: "section", id: section.section.id });
                editor.setPanelTab("elemento");
            }, children: [_jsx(Pencil, { "aria-hidden": true }), "Editar se\u00E7\u00E3o"] }, "editar"));
        if (editor.model.movimentos)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => {
                    editor.select({ kind: "section", id: section.section.id });
                    editor.setPanelTab("movimento");
                }, children: [_jsx(Wind, { "aria-hidden": true }), "Movimento\u2026"] }, "movimento"));
        if (!type?.obrigatoria)
            items.push(_jsxs(DropdownMenuItem, { onSelect: () => run([{ op: "set-section", secao: section.section.id, campo: "visivel", valor: !section.section.visivel }], section.section.visivel ? "Esconder seção" : "Mostrar seção"), children: [section.section.visivel ? _jsx(EyeOff, { "aria-hidden": true }) : _jsx(Eye, { "aria-hidden": true }), section.section.visivel ? "Esconder seção" : "Mostrar seção"] }, "visivel"));
        if (sectionLock)
            items.push(_jsx("p", { className: "max-w-64 px-2 py-1.5 text-xs text-muted-foreground", children: `${sectionLock} está editando um elemento desta seção: mover e remover a seção ficam indisponíveis até a edição terminar.` }, "travada"));
        else if (movable)
            items.push(_jsxs(DropdownMenuItem, { disabled: !neighbor(-1), onSelect: () => run([{ op: "move-section", secao: section.section.id, indice: section.index - 1 }], "Mover seção"), children: [_jsx(ArrowUp, { "aria-hidden": true }), "Mover para cima"] }, "subir"), _jsxs(DropdownMenuItem, { disabled: !neighbor(1), onSelect: () => run([{ op: "move-section", secao: section.section.id, indice: section.index + 1 }], "Mover seção"), children: [_jsx(ArrowDown, { "aria-hidden": true }), "Mover para baixo"] }, "descer"));
        if (sectionLock) {
            // Sem mover nem remover enquanto houver trava (explicado acima).
        }
        else if (sectionRemovable(editor.model, section.section)) {
            const sessions = section.section.blocos.filter((item) => editor.model.blocos[item.tipo]?.sessao).length;
            const lastSession = sessions > 0 && countSessionBlocks(editor.model, doc) === sessions;
            items.push(_jsx(DropdownMenuSeparator, {}, "sep"), _jsxs(DropdownMenuItem, { className: "text-destructive focus:text-destructive", onSelect: () => setConfirm({
                    title: `Remover a seção ${name}?`,
                    description: `A seção e os ${section.section.blocos.length} elementos dela saem do rascunho. Dá para desfazer (Ctrl+Z) enquanto o editor estiver aberto.${lastSession ? ` ${LANDING_NO_SESSION_WARNING}` : ""}`,
                    ops: [{ op: "remove-section", secao: section.section.id }],
                    label: "Remover seção",
                }), children: [_jsx(Trash2, { "aria-hidden": true }), "Remover se\u00E7\u00E3o"] }, "remover"));
        }
        else
            items.push(_jsx(DropdownMenuSeparator, {}, "sep"), _jsx("p", { className: "px-2 py-1.5 text-xs text-muted-foreground", children: "Se\u00E7\u00E3o obrigat\u00F3ria: n\u00E3o pode ser removida." }, "obrigatoria"));
    }
    return (_jsxs(_Fragment, { children: [_jsxs(DropdownMenu, { open: Boolean(target && (block || section)), onOpenChange: (open) => !open && onClose(), modal: false, children: [_jsx(DropdownMenuTrigger, { asChild: true, children: _jsx("span", { "aria-hidden": true, className: "pointer-events-none fixed size-px", style: { left: target?.point.x ?? 0, top: target?.point.y ?? 0 } }) }), _jsx(DropdownMenuContent, { align: "start", className: "min-w-52", "aria-label": "A\u00E7\u00F5es do elemento", children: items })] }), _jsx(SlotCodeDialog, { blockId: code, onClose: () => setCode(null) }), _jsx(AlertDialog, { open: confirm !== null, onOpenChange: (open) => !open && setConfirm(null), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: confirm?.title }), _jsx(AlertDialogDescription, { children: confirm?.description })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: () => {
                                        if (confirm)
                                            run(confirm.ops, confirm.label);
                                        setConfirm(null);
                                    }, children: "Remover" })] })] }) })] }));
}
