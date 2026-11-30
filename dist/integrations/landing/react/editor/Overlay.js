"use client";
import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useDraggable } from "@dnd-kit/core";
import { GripVertical, MoreHorizontal } from "lucide-react";
import { findSection, sectionLabel } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { targetLabel } from "./fields.js";
const box = (rect, pad = 0) => ({ position: "absolute", left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 });
function Label({ rect, scale, children, tone = "primary", action }) {
    const fontSize = 12 / scale;
    return (_jsxs("div", { "data-landing-ui": true, className: `absolute flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 font-sans font-medium shadow-sm ${tone === "primary" ? "bg-primary text-primary-foreground" : "bg-foreground text-background"}`, style: { left: rect.left, top: Math.max(0, rect.top - fontSize * 1.9), fontSize, lineHeight: 1.6, pointerEvents: action ? "auto" : "none" }, children: [children, action] }));
}
/** Alça de arrastar o bloco selecionado (o arraste solta nas faixas da `StructureLayer`). */
function DragHandle({ blockId, scale }) {
    const { attributes, listeners, setNodeRef } = useDraggable({ id: blockId });
    return (_jsx("button", { ref: setNodeRef, type: "button", "data-landing-ui": true, "aria-label": "Arrastar para mover", title: "Arrastar para mover", className: "inline-flex cursor-grab items-center justify-center rounded-sm hover:bg-primary-foreground/20 active:cursor-grabbing", style: { width: 18 / scale, height: 18 / scale, touchAction: "none" }, ...attributes, ...listeners, children: _jsx(GripVertical, { "aria-hidden": true, style: { width: 14 / scale, height: 14 / scale } }) }));
}
export function EditorOverlay({ rects, hover, scale, onOpenMenu }) {
    const editor = useLandingEditor();
    if (!editor.canEdit)
        return null;
    const border = 1.5 / scale;
    const selectedBlock = editor.selection?.kind === "block" ? editor.selection.id : null;
    const selectedSection = editor.selection?.kind === "section" ? editor.selection.id : null;
    const hoverRect = hover.blockId ? rects.blocks.get(hover.blockId) : hover.sectionId ? rects.sections.get(hover.sectionId) : undefined;
    const selectionRect = selectedBlock ? rects.blocks.get(selectedBlock) : selectedSection ? rects.sections.get(selectedSection) : undefined;
    const menuButton = (target) => (_jsx("button", { type: "button", "aria-label": "A\u00E7\u00F5es do elemento", className: "inline-flex items-center justify-center rounded-sm hover:bg-primary-foreground/20", style: { width: 18 / scale, height: 18 / scale }, onClick: (event) => {
            const frame = event.currentTarget.ownerDocument.defaultView?.frameElement;
            const outer = frame?.getBoundingClientRect();
            const inner = event.currentTarget.getBoundingClientRect();
            onOpenMenu(target, { x: (outer?.left ?? 0) + inner.right * scale, y: (outer?.top ?? 0) + inner.bottom * scale });
        }, children: _jsx(MoreHorizontal, { "aria-hidden": true, style: { width: 14 / scale, height: 14 / scale } }) }));
    const sectionName = (sectionId) => {
        const found = findSection(editor.doc, sectionId);
        return found ? `Seção ${sectionLabel(editor.model, found.section)}` : "Seção";
    };
    return (_jsxs("div", { "data-landing-ui": true, "aria-hidden": false, className: "pointer-events-none", style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483000 }, children: [editor.showEditables &&
                [...rects.blocks].map(([id, rect]) => (_jsx("div", { "data-landing-ui": true, "data-testid": "landing-editable-hint", className: "rounded-[2px] border-dashed border-primary/35", style: { ...box(rect, 2), borderWidth: border } }, id))), hoverRect && (hover.blockId ?? hover.sectionId) !== (selectedBlock ?? selectedSection) && (_jsxs(_Fragment, { children: [_jsx("div", { "data-landing-ui": true, className: "rounded-[2px] border-primary", style: { ...box(hoverRect, 2), borderWidth: border * 1.5, borderStyle: "solid" } }), _jsx(Label, { rect: hoverRect, scale: scale, children: hover.blockId ? targetLabel(editor.model, editor.doc, hover.blockId, hover.field) : sectionName(hover.sectionId) })] })), selectionRect && (_jsxs(_Fragment, { children: [_jsx("div", { "data-landing-ui": true, "data-testid": "landing-selection", className: "rounded-[2px] border-primary", style: { ...box(selectionRect, 3), borderWidth: border * 2, borderStyle: "solid" } }), _jsx(Label, { rect: selectionRect, scale: scale, action: _jsxs(_Fragment, { children: [selectedBlock && !editor.lockedBy(selectedBlock) && _jsx(DragHandle, { blockId: selectedBlock, scale: scale }), menuButton(selectedBlock ? { blockId: selectedBlock } : { sectionId: selectedSection })] }), children: selectedBlock ? targetLabel(editor.model, editor.doc, selectedBlock) : sectionName(selectedSection) })] }))] }));
}
