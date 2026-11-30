"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { blockAllowedIn, findBlock, findSection } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
export const dropId = (target) => `${target.sectionId}::${target.index}`;
export const parseDropId = (id) => {
    const [sectionId, index] = id.split("::");
    return sectionId && index !== undefined ? { sectionId, index: Number(index) } : null;
};
/** Posições de inserção numa seção: antes de cada bloco e depois do último (y no meio do espaço). */
function insertionPoints(section, rect, rects) {
    const blocks = section.blocos.map((block) => rects.blocks.get(block.id)).filter((item) => Boolean(item));
    if (!blocks.length)
        return [{ index: 0, y: rect.top + rect.height / 2 }];
    const points = [{ index: 0, y: blocks[0].top - 4 }];
    for (let i = 1; i < blocks.length; i++)
        points.push({ index: i, y: (blocks[i - 1].top + blocks[i - 1].height + blocks[i].top) / 2 });
    points.push({ index: blocks.length, y: blocks[blocks.length - 1].top + blocks[blocks.length - 1].height + 4 });
    return points;
}
function DropZone({ target, rect, y, scale }) {
    const { setNodeRef, isOver } = useDroppable({ id: dropId(target), data: target });
    const height = 20 / scale;
    return (_jsx("div", { ref: setNodeRef, "data-landing-ui": true, "data-testid": "landing-drop-zone", style: { position: "absolute", left: rect.left, top: y - height / 2, width: rect.width, height, pointerEvents: "none" }, children: _jsx("div", { className: isOver ? "bg-primary" : "bg-primary/25", style: { position: "absolute", left: 0, right: 0, top: height / 2 - (isOver ? 2 : 1) / scale, height: (isOver ? 4 : 2) / scale, borderRadius: 2 / scale } }) }));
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
    if (dragging) {
        return (_jsx("div", { "data-landing-ui": true, style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483002 }, children: doc.secoes
                .filter((section) => section.visivel && blockAllowedIn(editor.model, section.tipo, dragging.tipo))
                .flatMap((section) => {
                const rect = rects.sections.get(section.id);
                if (!rect)
                    return [];
                return insertionPoints(section, rect, rects).map((point) => _jsx(DropZone, { target: { sectionId: section.id, index: point.index }, rect: rect, y: point.y, scale: scale }, `${section.id}-${point.index}`));
            }) }));
    }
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
