"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "framer-motion";
import { GripVertical } from "lucide-react";
import { cn } from "../lib/utils.js";
/** Só desloca na vertical (a lista é uma coluna). Identidade estável, fora do componente. */
const restrictToVerticalAxis = ({ transform }) => ({ ...transform, x: 0 });
const MODIFIERS = [restrictToVerticalAxis];
/** Acima desta quantidade a lista é virtualizada (só as linhas visíveis ficam no DOM). */
export const SORTABLE_VIRTUALIZE_ABOVE = 50;
function Row({ item, id, disabled, handleLabel, handleTooltip, renderItem, virtual }) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
    const handle = (_jsx("button", { ref: setActivatorNodeRef, type: "button", disabled: disabled, "aria-label": handleLabel, title: handleTooltip && !disabled ? handleTooltip : undefined, className: cn("flex size-8 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground", disabled ? "cursor-not-allowed opacity-40" : "cursor-grab hover:bg-accent active:cursor-grabbing"), ...(disabled ? {} : { ...attributes, ...listeners }), children: _jsx(GripVertical, { className: "h-4 w-4", "aria-hidden": true }) }));
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        ...(virtual ? { position: "absolute", top: virtual.top, left: 0, right: 0, paddingBottom: 8 } : {}),
    };
    return (_jsx("li", { ref: (node) => {
            setNodeRef(node);
            virtual?.measure(node);
        }, "data-index": virtual?.index, style: style, className: cn("list-none", isDragging && "relative z-10 opacity-60"), children: _jsx(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.2 }, children: renderItem(item, { handle, isDragging }) }) }));
}
/**
 * Lista vertical que se reordena arrastando pela alça (dnd-kit; teclado: Espaço na alça e setas). Controlada: quem usa
 * aplica a nova ordem ao receber `onReorder`. Acima de `virtualizeAbove` itens vira uma área rolável virtualizada.
 */
export function SortableList({ items, getId, onReorder, renderItem, disabled = false, label, handleLabel, handleTooltip, className, virtualizeAbove = SORTABLE_VIRTUALIZE_ABOVE, estimatedRowHeight = 96 }) {
    const [activeId, setActiveId] = useState(null);
    const scrollRef = useRef(null);
    const virtualized = items.length > virtualizeAbove;
    const virtualizer = useVirtualizer({ count: virtualized ? items.length : 0, getScrollElement: () => scrollRef.current, estimateSize: () => estimatedRowHeight, overscan: 8 });
    const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
    const ids = items.map(getId);
    function onDragEnd(event) {
        setActiveId(null);
        const { active, over } = event;
        if (!over || active.id === over.id)
            return;
        const from = ids.indexOf(String(active.id));
        const to = ids.indexOf(String(over.id));
        if (from === -1 || to === -1)
            return;
        onReorder(arrayMove(ids, from, to));
    }
    const activeItem = activeId ? items.find((item) => getId(item) === activeId) : undefined;
    const row = (item, virtual) => _jsx(Row, { item: item, id: getId(item), disabled: disabled, handleLabel: handleLabel(item), handleTooltip: handleTooltip, renderItem: renderItem, virtual: virtual }, getId(item));
    return (_jsxs(DndContext, { sensors: sensors, collisionDetection: closestCenter, modifiers: MODIFIERS, onDragStart: (e) => setActiveId(String(e.active.id)), onDragEnd: onDragEnd, onDragCancel: () => setActiveId(null), children: [_jsx(SortableContext, { items: ids, strategy: verticalListSortingStrategy, disabled: disabled, children: virtualized ? (_jsx("div", { ref: scrollRef, "data-testid": "sortable-scroll", className: "max-h-[calc(100vh-22rem)] min-h-60 overflow-y-auto", children: _jsx("ul", { "aria-label": label, className: cn("relative m-0 list-none p-0", className), style: { height: virtualizer.getTotalSize() }, children: virtualizer.getVirtualItems().map((virtual) => row(items[virtual.index], { index: virtual.index, top: virtual.start, measure: virtualizer.measureElement })) }) })) : (_jsx("ul", { "aria-label": label, className: cn("m-0 flex list-none flex-col gap-2 p-0", className), children: items.map((item) => row(item)) })) }), _jsx(DragOverlay, { children: activeItem ? _jsx("div", { className: "pointer-events-none rounded-lg shadow-lg", children: renderItem(activeItem, { handle: _jsx("span", { className: "size-8" }), isDragging: true }) }) : null })] }));
}
