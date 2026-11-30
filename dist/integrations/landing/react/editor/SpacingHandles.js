"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { findBlock, findSection } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { columnsForWidth, dragSpacing, horizontalGuides } from "./snap.js";
import { withDeviceValue } from "./TokenControls.js";
const px = (value) => Number.parseFloat(value) || 0;
/** Largura da área de arrastar (px da tela), no centro da borda: o resto da linha fica livre para os botões "Adicionar". */
const GRIP = 72;
function elementOf(doc, attribute, id) {
    return doc?.querySelector(`[${attribute}="${CSS.escape(id)}"]`) ?? null;
}
export function SpacingHandles({ rects, scale }) {
    const editor = useLandingEditor();
    const rootRef = useRef(null);
    const [drag, setDrag] = useState(null);
    const [columns, setColumns] = useState(null);
    const doc = rootRef.current?.ownerDocument ?? null;
    const steps = editor.model.espacamentos;
    const handles = [];
    let columnHandle = null;
    if (editor.canEdit && editor.selection && !editor.editing) {
        const view = doc?.defaultView;
        if (editor.selection.kind === "section") {
            const found = findSection(editor.doc, editor.selection.id);
            const rect = rects.sections.get(editor.selection.id);
            const element = elementOf(doc, "data-landing-section", editor.selection.id);
            if (found && rect && element && view) {
                const style = view.getComputedStyle(element);
                const section = found.section;
                const set = (campo) => (valor) => ({ op: "set-section", secao: section.id, campo, valor });
                handles.push({ id: "topo", label: "Respiro de cima", y: rect.top + px(style.paddingTop), left: rect.left, width: rect.width, edge: rect.top + px(style.paddingTop), px: px(style.paddingTop), direction: 1, value: section.espacamento.topo, op: set("espacamento.topo") });
                handles.push({ id: "base", label: "Respiro de baixo", y: rect.top + rect.height - px(style.paddingBottom), left: rect.left, width: rect.width, edge: rect.top + rect.height - px(style.paddingBottom), px: px(style.paddingBottom), direction: -1, value: section.espacamento.base, op: set("espacamento.base") });
                const second = section.blocos[1] && elementOf(doc, "data-landing-block", section.blocos[1].id);
                const first = section.blocos[0] && rects.blocks.get(section.blocos[0].id);
                if (section.layout.modo === "pilha" && second && first) {
                    const gap = px(view.getComputedStyle(second).marginTop);
                    handles.push({ id: "gap", label: "Espaço entre os blocos", y: first.top + first.height + gap / 2, left: first.left, width: first.width, edge: first.top + first.height + gap, px: gap, direction: 1, value: section.espacamento.gap, op: set("espacamento.gap") });
                }
            }
        }
        else {
            const found = findBlock(editor.doc, editor.selection.id);
            const rect = rects.blocks.get(editor.selection.id);
            const element = elementOf(doc, "data-landing-block", editor.selection.id);
            if (found && rect && element && view) {
                const style = view.getComputedStyle(element);
                const block = found.block;
                const set = (campo) => (valor) => ({ op: "set-block-spacing", bloco: block.id, campo, valor });
                handles.push({ id: "antes", label: "Espaço antes", y: rect.top, left: rect.left, width: rect.width, edge: rect.top, px: px(style.marginTop), direction: 1, value: block.espacamento.antes, op: set("antes") });
                handles.push({ id: "depois", label: "Espaço depois", y: rect.top + rect.height, left: rect.left, width: rect.width, edge: rect.top + rect.height, px: px(style.marginBottom), direction: 1, value: block.espacamento.depois, op: set("depois") });
                if (found.section.layout.modo === "grade")
                    columnHandle = { blockId: block.id, rect };
            }
        }
    }
    const start = (handle) => (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ handle, startY: event.clientY, label: `${handle.label}: ${Math.round(handle.px)}`, guide: null, last: null });
    };
    const move = (event) => {
        if (!drag)
            return;
        const exclude = editor.selection?.kind === "block" ? rects.blocks.get(editor.selection.id) : undefined;
        const guides = horizontalGuides([...rects.blocks.values()], exclude);
        const delta = (event.clientY - drag.startY) * drag.handle.direction;
        const { step, guide } = dragSpacing({ startPx: drag.handle.px, delta, edgeStart: drag.handle.edge, guides: drag.handle.direction === 1 ? guides : guides.map((g) => 2 * drag.handle.edge - g), scale, steps });
        const next = withDeviceValue(drag.handle.value, editor.device, step.token);
        let last = drag.last;
        if (drag.label !== `${drag.handle.label}: ${step.px}`) {
            last = drag.handle.op(next);
            editor.apply([last], { label: drag.handle.label, key: `arraste:${drag.handle.id}:${editor.selection?.id}` });
        }
        setDrag({ ...drag, last, label: `${drag.handle.label}: ${step.px}`, guide: guide === null ? null : drag.handle.direction === 1 ? guide : 2 * drag.handle.edge - guide });
    };
    const end = () => {
        if (!drag)
            return;
        if (drag.last)
            editor.apply([drag.last], { label: drag.handle.label, key: `arraste:${drag.handle.id}:${editor.selection?.id}`, confirm: true });
        setDrag(null);
    };
    const startColumns = (event) => {
        if (!columnHandle)
            return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        const found = findBlock(editor.doc, columnHandle.blockId);
        const container = elementOf(doc, "data-landing-block", columnHandle.blockId)?.parentElement;
        if (!found || !container || !doc?.defaultView)
            return;
        const box = container.getBoundingClientRect();
        const total = doc.defaultView.getComputedStyle(container).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
        setColumns({ blockId: found.block.id, startX: event.clientX, startWidth: columnHandle.rect.width, contentLeft: box.left + (doc.defaultView.scrollX ?? 0), contentWidth: box.width, total, guide: columnHandle.rect.width, colunas: 0, value: found.block.colunas, last: null });
    };
    const moveColumns = (event) => {
        if (!columns)
            return;
        const { colunas, guide } = columnsForWidth(columns.startWidth + event.clientX - columns.startX, columns.contentWidth, columns.total, scale);
        let last = columns.last;
        if (colunas !== columns.colunas) {
            last = { op: "set-block-columns", bloco: columns.blockId, valor: withDeviceValue(columns.value, editor.device, colunas) };
            editor.apply([last], { label: "Largura do bloco", key: `colunas:${columns.blockId}` });
        }
        setColumns({ ...columns, colunas, guide, last });
    };
    const thickness = 6 / scale;
    const font = 12 / scale;
    const dashed = { borderTopWidth: 1 / scale, borderTopStyle: "dashed" };
    return (_jsxs("div", { ref: rootRef, "data-landing-ui": true, style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483001 }, children: [handles.map((handle) => {
                const active = drag?.handle.id === handle.id;
                return (_jsxs("div", { "data-landing-ui": true, children: [_jsx("div", { "data-landing-ui": true, role: "slider", "aria-label": handle.label, "aria-valuenow": Math.round(handle.px), "aria-valuetext": `${Math.round(handle.px)} px`, tabIndex: -1, title: `${handle.label}: ${Math.round(handle.px)} — arraste para mudar`, className: "group absolute flex cursor-row-resize items-center justify-center", style: { left: handle.left + handle.width / 2 - GRIP / scale / 2, top: handle.y - thickness, width: GRIP / scale, height: thickness * 2, pointerEvents: "auto", touchAction: "none" }, onPointerDown: start(handle), onPointerMove: move, onPointerUp: end, onPointerCancel: end, children: _jsx("span", { className: `rounded-full bg-primary ${active ? "opacity-100" : "opacity-60 group-hover:opacity-100"}`, style: { width: 48 / scale, height: 4 / scale } }) }), active && (_jsx("span", { "data-landing-ui": true, className: "absolute whitespace-nowrap rounded-sm bg-foreground px-1.5 font-sans font-medium text-background shadow-sm", style: { left: handle.left + handle.width / 2, top: handle.y + thickness, fontSize: font, lineHeight: 1.6, transform: "translateX(-50%)", pointerEvents: "none" }, children: drag.label }))] }, handle.id));
            }), drag?.guide != null && _jsx("div", { "data-landing-ui": true, "data-testid": "landing-guide", className: "absolute border-primary", style: { left: 0, top: drag.guide, width: rects.page.width, ...dashed, pointerEvents: "none" } }), columnHandle && (_jsx("div", { "data-landing-ui": true, role: "slider", "aria-label": "Largura do bloco (colunas)", title: "Largura do bloco \u2014 arraste para ocupar mais ou menos colunas", className: "absolute flex cursor-col-resize items-center justify-center", style: { left: columnHandle.rect.left + columnHandle.rect.width - thickness, top: columnHandle.rect.top, width: thickness * 2, height: columnHandle.rect.height, pointerEvents: "auto", touchAction: "none" }, onPointerDown: startColumns, onPointerMove: moveColumns, onPointerUp: () => {
                    if (columns?.last)
                        editor.apply([columns.last], { label: "Largura do bloco", key: `colunas:${columns.blockId}`, confirm: true });
                    setColumns(null);
                }, children: _jsx("span", { className: "rounded-full bg-primary", style: { width: 4 / scale, height: 48 / scale } }) })), columns &&
                Array.from({ length: columns.total + 1 }, (_, index) => (_jsx("div", { "data-landing-ui": true, className: "absolute border-primary/60", style: { left: columns.contentLeft + (index * columns.contentWidth) / columns.total, top: 0, height: rects.page.height, borderLeftWidth: 1 / scale, borderLeftStyle: "dashed", pointerEvents: "none" } }, index))), columns && columnHandle && (_jsx("span", { "data-landing-ui": true, className: "absolute whitespace-nowrap rounded-sm bg-foreground px-1.5 font-sans font-medium text-background", style: { left: columns.contentLeft + columns.guide, top: columnHandle.rect.top, fontSize: font, lineHeight: 1.6, pointerEvents: "none" }, children: `${columns.colunas || "?"} de ${columns.total} colunas` }))] }));
}
