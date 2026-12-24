"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../../../../react/ui/button.js";
import { FieldTrigger } from "../../../../../../react/ui/field-trigger.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../../react/ui/select.js";
import { MAX_MODEL_FALLBACKS, fallbackConflict } from "../../model-fallbacks.js";
import { ModelSearchPicker } from "./ModelSearchPicker.js";
const DEFAULT_OPTION = "__default__";
const DEFAULT_DESCRIPTION = "Tentados em ordem, no mesmo turno, quando o modelo falha no provedor (limite de uso, cota, indisponível). O agente continua o mesmo.";
/** Problema de um item da lista (mesma regra do schema): igual ao principal ou repetido. */
export function fallbackIssue(list, index, primary) {
    const conflict = fallbackConflict(list, index, primary);
    return conflict === "primary" ? "Igual ao modelo principal" : conflict === "duplicate" ? "Modelo repetido" : null;
}
/** Texto curto da lista ("GPT-5 (high) → DeepSeek V3"), para o resumo herdado. */
export function describeFallbacks(list, models) {
    if (!list?.length)
        return "sem fallback";
    return list.map((item) => `${models?.find((model) => model.id === item.model)?.name ?? item.model}${item.variant ? ` (${item.variant})` : ""}`).join(" → ");
}
/**
 * Lista ordenada de modelos de fallback (até 5): tentados em ordem quando o modelo
 * principal (ou o anterior da lista) falha no provedor. Ordem por arrastar (dnd-kit). Compartilhada
 * pelas mesas, agentes (Adversário, Arquiteto, Revisor, Refinador, Maddox) e rotineiros (OPE-181).
 */
export function FallbackModelsField({ id, value, onChange, models, primary: primaryChoice, description = DEFAULT_DESCRIPTION, variants = true, disabled = false }) {
    // Sem variantes, o mesmo modelo é sempre conflito, qualquer que seja a variante do principal.
    const primary = variants ? primaryChoice : { ...primaryChoice, variant: null };
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
    const ids = value.map((_, index) => `${id}-item-${index}`);
    const onDragEnd = ({ active, over }) => {
        if (!over || active.id === over.id)
            return;
        onChange(arrayMove(value, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
    };
    const update = (index, patch) => onChange(value.map((item, position) => (position === index ? { ...item, ...patch } : item)));
    return (_jsxs("div", { className: "space-y-2", role: "group", "aria-labelledby": `${id}-label`, children: [_jsxs("div", { children: [_jsx("p", { id: `${id}-label`, className: "text-sm font-medium", children: "Modelos de fallback" }), _jsx("p", { className: "text-xs text-muted-foreground", children: description })] }), _jsx(DndContext, { sensors: sensors, collisionDetection: closestCenter, onDragEnd: onDragEnd, children: _jsx(SortableContext, { items: ids, strategy: verticalListSortingStrategy, children: _jsx("ul", { className: "space-y-2", children: _jsx(AnimatePresence, { initial: false, children: value.map((item, index) => (_jsx(FallbackRow, { sortableId: ids[index], rowId: `${id}-${index}`, index: index, item: item, models: models, variants: variants, disabled: disabled, issue: fallbackIssue(value, index, primary), onPick: (model) => update(index, { model: model.id, variant: null }), onVariant: (variant) => update(index, { variant }), onRemove: () => onChange(value.filter((_, position) => position !== index)) }, ids[index]))) }) }) }) }), value.length < MAX_MODEL_FALLBACKS ? (_jsx(ModelSearchPicker, { trigger: _jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5", disabled: disabled, children: [_jsx(Plus, { className: "h-3.5 w-3.5", "aria-hidden": true }), " Adicionar fallback"] }), models: models, onPick: (model) => onChange([...value, { model: model.id, variant: null }]), align: "start" })) : (_jsxs("p", { className: "text-xs text-muted-foreground", children: ["Limite de ", MAX_MODEL_FALLBACKS, " modelos de fallback."] }))] }));
}
function FallbackRow({ sortableId, rowId, index, item, models, variants, disabled, issue, onPick, onVariant, onRemove }) {
    const reduced = useReducedMotion();
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortableId, disabled });
    const model = models.data?.find((entry) => entry.id === item.model);
    const showVariants = variants && Boolean(model && model.variants.length > 0);
    return (_jsx(motion.li, { ref: setNodeRef, style: { transform: CSS.Transform.toString(transform), transition }, initial: reduced ? false : { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: reduced ? { opacity: 0 } : { opacity: 0, height: 0 }, transition: { duration: 0.18 }, className: isDragging ? "relative z-10 opacity-80" : undefined, children: _jsxs("div", { className: "flex items-start gap-2", children: [_jsx("button", { type: "button", className: "mt-2 cursor-grab text-muted-foreground hover:text-foreground", "aria-label": `Arrastar o fallback ${index + 1}`, ...attributes, ...listeners, children: _jsx(GripVertical, { className: "h-4 w-4", "aria-hidden": true }) }), _jsxs("span", { className: "mt-2 w-4 shrink-0 text-xs text-muted-foreground", children: [index + 1, "."] }), _jsxs("div", { className: "grid min-w-0 flex-1 gap-2 sm:grid-cols-2", children: [_jsx("div", { className: showVariants ? "min-w-0" : "min-w-0 sm:col-span-2", children: _jsx(ModelSearchPicker, { trigger: _jsx(FieldTrigger, { id: `${rowId}-model`, placeholder: "Escolha o modelo", disabled: disabled, value: model ? model.name : item.model }), models: models, onPick: onPick, matchTriggerWidth: true }) }), showVariants && model && (_jsxs(Select, { disabled: disabled, value: item.variant ?? DEFAULT_OPTION, onValueChange: (next) => onVariant(next === DEFAULT_OPTION ? null : next), children: [_jsx(SelectTrigger, { id: `${rowId}-variant`, className: "w-full", "aria-label": `Variante do fallback ${index + 1}`, children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\u00E3o do modelo" }), model.variants.map((variant) => (_jsx(SelectItem, { value: variant, children: variant }, variant)))] })] })), issue && _jsx("p", { className: "text-xs text-destructive sm:col-span-2", children: issue })] }), _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0", disabled: disabled, "aria-label": `Remover o fallback ${index + 1}`, onClick: onRemove, children: _jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })] }) }));
}
