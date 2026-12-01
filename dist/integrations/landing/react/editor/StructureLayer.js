"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Plus } from "lucide-react";
import { blockAllowedIn, findBlock, findSection, sectionLabel } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { insertionPoints, moveIndex } from "./drag.js";
export const dropId = (target) => `${target.sectionId}::${target.index}`;
export const parseDropId = (id) => {
    const [sectionId, index] = id.split("::");
    return sectionId && index !== undefined ? { sectionId, index: Number(index) } : null;
};
function DropZone({ candidate, active, scale }) {
    const height = 20 / scale;
    return (_jsx("div", { "data-landing-ui": true, "data-testid": "landing-drop-zone", "data-active": active ? "" : undefined, style: { position: "absolute", left: candidate.left, top: candidate.y - height / 2, width: candidate.width, height, pointerEvents: "none" }, children: _jsx("div", { className: active ? "bg-primary" : "bg-primary/25", style: { position: "absolute", left: 0, right: 0, top: height / 2 - (active ? 2 : 1) / scale, height: (active ? 4 : 2) / scale, borderRadius: 2 / scale } }) }));
}
/** Faixas de encaixe, o fantasma que segue o ponteiro e o rótulo do destino. */
function DragLayer({ drag, scale }) {
    const editor = useLandingEditor();
    const font = 12 / scale;
    const section = drag.target ? findSection(editor.doc, drag.target.sectionId) : null;
    // Posição final (na mesma seção, o bloco sai do lugar antigo antes de entrar no novo).
    const from = findBlock(editor.doc, drag.block.id);
    const finalIndex = drag.target && from ? (moveIndex({ sectionId: from.section.id, index: from.blockIndex }, drag.target) ?? from.blockIndex) : (drag.target?.index ?? 0);
    return (_jsxs("div", { "data-landing-ui": true, style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483002 }, children: [drag.candidates.map((candidate) => (_jsx(DropZone, { candidate: candidate, active: drag.target?.sectionId === candidate.sectionId && drag.target.index === candidate.index, scale: scale }, `${candidate.sectionId}-${candidate.index}`))), _jsx("div", { "data-landing-ui": true, "data-testid": "landing-drag-ghost", "data-snapped": drag.ghost.snapped ? "" : undefined, "aria-hidden": true, className: "overflow-hidden rounded-sm border border-primary bg-background/90 shadow-lg", style: { position: "absolute", left: drag.ghost.left, top: drag.ghost.top, width: drag.ghost.width, maxHeight: 240 / scale, opacity: 0.9, pointerEvents: "none", borderWidth: 1.5 / scale }, dangerouslySetInnerHTML: { __html: drag.ghost.html } }), drag.target && section && (_jsx("span", { "data-landing-ui": true, "data-testid": "landing-drop-label", className: "absolute whitespace-nowrap rounded-sm bg-primary px-1.5 font-sans font-medium text-primary-foreground shadow-sm", style: { left: drag.target.left + 8 / scale, top: drag.target.y + 4 / scale, fontSize: font, lineHeight: 1.6, pointerEvents: "none" }, children: `Soltar em Seção ${sectionLabel(editor.model, section.section)} · posição ${finalIndex + 1}` }))] }));
}
function AddButton({ label, x, y, scale, onClick }) {
    const size = 22 / scale;
    return (_jsx("button", { type: "button", "data-landing-ui": true, "aria-label": label, title: label, onClick: onClick, className: "absolute inline-flex items-center justify-center rounded-full border border-primary bg-background text-primary shadow-sm hover:bg-primary hover:text-primary-foreground", style: { left: x - size / 2, top: y - size / 2, width: size, height: size, pointerEvents: "auto" }, children: _jsx(Plus, { "aria-hidden": true, style: { width: 14 / scale, height: 14 / scale } }) }));
}
export function StructureLayer({ rects, scale, dragging, onAdd }) {
    const editor = useLandingEditor();
    if (!editor.canEdit || editor.editing)
        return null;
    const doc = editor.doc;
    const focusSectionId = editor.selection?.kind === "section" ? editor.selection.id : editor.selection?.kind === "block" ? (findBlock(doc, editor.selection.id)?.section.id ?? null) : null;
    const focus = focusSectionId ? findSection(doc, focusSectionId) : null;
    if (dragging)
        return _jsx(DragLayer, { drag: dragging, scale: scale });
    const buttons = [];
    if (focus && focus.section.visivel) {
        const rect = rects.sections.get(focus.section.id);
        if (rect) {
            const hasLibrary = Object.values(editor.model.blocos).some((type) => type.novo && blockAllowedIn(editor.model, focus.section.tipo, type.tipo));
            if (hasLibrary)
                for (const point of insertionPoints(focus.section, rect, rects))
                    buttons.push({ key: `b-${point.index}`, label: "Adicionar elemento aqui", x: rect.left + rect.width - 28 / scale, y: point.y, target: { kind: "block", sectionId: focus.section.id, index: point.index } });
            const first = doc.secoes[0];
            const last = doc.secoes[doc.secoes.length - 1];
            const fixedFirst = editor.model.secoes[first.tipo]?.posicao === "primeira";
            const fixedLast = editor.model.secoes[last.tipo]?.posicao === "ultima";
            if (!(focus.index === 0 && fixedFirst))
                buttons.push({ key: "s-top", label: "Adicionar seção acima", x: rect.left + 24 / scale, y: rect.top, target: { kind: "section", index: focus.index } });
            if (!(focus.index === doc.secoes.length - 1 && fixedLast))
                buttons.push({ key: "s-bottom", label: "Adicionar seção abaixo", x: rect.left + 24 / scale, y: rect.top + rect.height, target: { kind: "section", index: focus.index + 1 } });
        }
    }
    return (_jsx("div", { "data-landing-ui": true, style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483002 }, children: buttons.map((button) => (_jsx(AddButton, { label: button.label, x: button.x, y: button.y, scale: scale, onClick: () => onAdd(button.target) }, button.key))) }));
}
