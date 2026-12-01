"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useState } from "react";
import { findBlock } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { sizeOptionsFor } from "./FieldEditors.js";
import { nearestSize } from "./snap.js";
import { withDeviceValue } from "./TokenControls.js";
const asResponsive = (value) => {
    const record = value && typeof value === "object" ? value : {};
    return { base: typeof record.base === "string" ? record.base : null, lg: typeof record.lg === "string" ? record.lg : null };
};
export function ResizeHandles({ rects, scale }) {
    const editor = useLandingEditor();
    const [doc, setDoc] = useState(null);
    const rootRef = useCallback((node) => {
        if (node)
            setDoc(node.ownerDocument);
    }, []);
    const [drag, setDrag] = useState(null);
    if (!editor.canEdit || editor.selection?.kind !== "block" || editor.editing)
        return _jsx("div", { ref: rootRef, "data-landing-ui": true, hidden: true });
    const blockId = editor.selection.id;
    const found = findBlock(editor.doc, blockId);
    const field = found ? editor.model.blocos[found.block.tipo]?.fields.find((item) => item.kind === "tamanho" && item.arrastavel) : undefined;
    const wrapper = doc?.querySelector(`[data-landing-block="${CSS.escape(blockId)}"]`) ?? null;
    const target = wrapper?.querySelector("[data-landing-resize]") ?? wrapper;
    const view = doc?.defaultView;
    if (!found || !field || !wrapper || !target || !view || editor.lockedBy(blockId) || !rects.blocks.has(blockId))
        return _jsx("div", { ref: rootRef, "data-landing-ui": true, hidden: true });
    const box = target.getBoundingClientRect();
    const outer = wrapper.getBoundingClientRect();
    const rect = { left: box.left + view.scrollX, top: box.top + view.scrollY, width: box.width, height: box.height };
    const vertical = field.arrastavel === "vertical";
    const options = sizeOptionsFor(field, found.section.tipo);
    const value = asResponsive(found.block.conteudo[field.path]);
    const describe = (option) => `${field.label}: ${option ? option.label : "padrão"}`;
    const start = (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        const centered = Math.abs(box.left - outer.left - (outer.right - box.right)) < 2 && box.width < outer.width - 2;
        setDrag({ start: vertical ? event.clientY : event.clientX, startSize: vertical ? box.height : box.width, available: outer.width, factor: !vertical && centered ? 2 : 1, options, value, label: describe(null), last: null });
    };
    const move = (event) => {
        if (!drag)
            return;
        const delta = ((vertical ? event.clientY : event.clientX) - drag.start) * drag.factor;
        const option = nearestSize(drag.options, drag.startSize + delta, drag.available);
        if (!option)
            return;
        const label = describe(option);
        if (label === drag.label)
            return;
        const last = { op: "set-field", bloco: blockId, campo: field.path, valor: withDeviceValue(drag.value, editor.device, option.token) };
        editor.apply([last], { label: field.label, key: `tamanho:${blockId}:${field.path}` });
        setDrag({ ...drag, label, last });
    };
    const end = () => {
        if (!drag)
            return;
        if (drag.last)
            editor.apply([drag.last], { label: field.label, key: `tamanho:${blockId}:${field.path}`, confirm: true });
        setDrag(null);
    };
    const grip = 12 / scale;
    const font = 12 / scale;
    const style = vertical
        ? { left: rect.left + rect.width / 2 - 24 / scale, top: rect.top + rect.height - grip / 2, width: 48 / scale, height: grip, cursor: "ns-resize" }
        : { left: rect.left + rect.width - grip / 2, top: rect.top + rect.height / 2 - 24 / scale, width: grip, height: 48 / scale, cursor: "ew-resize" };
    return (_jsxs("div", { ref: rootRef, "data-landing-ui": true, style: { position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483001 }, children: [_jsx("div", { "data-landing-ui": true, className: "absolute border border-dashed border-primary", style: { left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderWidth: 1 / scale, pointerEvents: "none" } }), _jsx("div", { "data-landing-ui": true, "data-testid": "landing-resize-handle", role: "slider", "aria-label": `${field.label} — arraste para mudar`, "aria-valuetext": drag?.label ?? describe(options.find((option) => option.token === (editor.device === "desktop" ? (value.lg ?? value.base) : value.base)) ?? null), tabIndex: -1, title: `${field.label} — arraste para mudar`, className: "absolute flex items-center justify-center rounded-full border border-primary bg-background shadow-sm", style: { ...style, pointerEvents: "auto", touchAction: "none" }, onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end, children: _jsx("span", { className: "rounded-full bg-primary", style: vertical ? { width: 24 / scale, height: 3 / scale } : { width: 3 / scale, height: 24 / scale } }) }), drag && (_jsx("span", { "data-landing-ui": true, className: "absolute whitespace-nowrap rounded-sm bg-foreground px-1.5 font-sans font-medium text-background shadow-sm", style: { left: rect.left + rect.width / 2, top: rect.top + rect.height + grip, fontSize: font, lineHeight: 1.6, transform: "translateX(-50%)", pointerEvents: "none" }, children: drag.label }))] }));
}
