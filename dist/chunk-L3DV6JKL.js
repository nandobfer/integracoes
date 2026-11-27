"use client";
import {
  ModelSearchPicker
} from "./chunk-7FR3SDO2.js";
import {
  FieldTrigger
} from "./chunk-VQLB5GLZ.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/model-picker/FallbackModelsField.tsx
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { MAX_MODEL_FALLBACKS, fallbackConflict } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/model-fallbacks";
import { jsx, jsxs } from "react/jsx-runtime";
var DEFAULT_OPTION = "__default__";
function fallbackIssue(list, index, primary) {
  const conflict = fallbackConflict(list, index, primary);
  return conflict === "primary" ? "Igual ao modelo principal" : conflict === "duplicate" ? "Modelo repetido" : null;
}
function describeFallbacks(list, models) {
  if (!list?.length) return "sem fallback";
  return list.map((item) => `${models?.find((model) => model.id === item.model)?.name ?? item.model}${item.variant ? ` (${item.variant})` : ""}`).join(" \u2192 ");
}
function FallbackModelsField({ id, value, onChange, models, primary }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = value.map((_, index) => `${id}-item-${index}`);
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onChange(arrayMove(value, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };
  const update = (index, patch) => onChange(value.map((item, position) => position === index ? { ...item, ...patch } : item));
  return /* @__PURE__ */ jsxs("div", { className: "space-y-2", role: "group", "aria-labelledby": `${id}-label`, children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("p", { id: `${id}-label`, className: "text-sm font-medium", children: "Modelos de fallback" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: "Tentados em ordem, no mesmo turno, quando o modelo falha no provedor (limite de uso, cota, indispon\xEDvel). O agente continua o mesmo." })
    ] }),
    /* @__PURE__ */ jsx(DndContext, { sensors, collisionDetection: closestCenter, onDragEnd, children: /* @__PURE__ */ jsx(SortableContext, { items: ids, strategy: verticalListSortingStrategy, children: /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: value.map((item, index) => /* @__PURE__ */ jsx(
      FallbackRow,
      {
        sortableId: ids[index],
        rowId: `${id}-${index}`,
        index,
        item,
        models,
        issue: fallbackIssue(value, index, primary),
        onPick: (model) => update(index, { model: model.id, variant: null }),
        onVariant: (variant) => update(index, { variant }),
        onRemove: () => onChange(value.filter((_, position) => position !== index))
      },
      ids[index]
    )) }) }) }) }),
    value.length < MAX_MODEL_FALLBACKS ? /* @__PURE__ */ jsx(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5", children: [
          /* @__PURE__ */ jsx(Plus, { className: "h-3.5 w-3.5", "aria-hidden": true }),
          " Adicionar fallback"
        ] }),
        models,
        onPick: (model) => onChange([...value, { model: model.id, variant: null }]),
        align: "start"
      }
    ) : /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
      "Limite de ",
      MAX_MODEL_FALLBACKS,
      " modelos de fallback."
    ] })
  ] });
}
function FallbackRow({ sortableId, rowId, index, item, models, issue, onPick, onVariant, onRemove }) {
  const reduced = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortableId });
  const model = models.data?.find((entry) => entry.id === item.model);
  return /* @__PURE__ */ jsx(
    motion.li,
    {
      ref: setNodeRef,
      style: { transform: CSS.Transform.toString(transform), transition },
      initial: reduced ? false : { opacity: 0, y: 4 },
      animate: { opacity: 1, y: 0 },
      exit: reduced ? { opacity: 0 } : { opacity: 0, height: 0 },
      transition: { duration: 0.18 },
      className: isDragging ? "relative z-10 opacity-80" : void 0,
      children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2", children: [
        /* @__PURE__ */ jsx("button", { type: "button", className: "mt-2 cursor-grab text-muted-foreground hover:text-foreground", "aria-label": `Arrastar o fallback ${index + 1}`, ...attributes, ...listeners, children: /* @__PURE__ */ jsx(GripVertical, { className: "h-4 w-4", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs("span", { className: "mt-2 w-4 shrink-0 text-xs text-muted-foreground", children: [
          index + 1,
          "."
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid min-w-0 flex-1 gap-2 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsx("div", { className: model && model.variants.length > 0 ? "min-w-0" : "min-w-0 sm:col-span-2", children: /* @__PURE__ */ jsx(ModelSearchPicker, { trigger: /* @__PURE__ */ jsx(FieldTrigger, { id: `${rowId}-model`, placeholder: "Escolha o modelo", value: model ? model.name : item.model }), models, onPick, matchTriggerWidth: true }) }),
          model && model.variants.length > 0 && /* @__PURE__ */ jsxs(Select, { value: item.variant ?? DEFAULT_OPTION, onValueChange: (next) => onVariant(next === DEFAULT_OPTION ? null : next), children: [
            /* @__PURE__ */ jsx(SelectTrigger, { id: `${rowId}-variant`, className: "w-full", "aria-label": `Variante do fallback ${index + 1}`, children: /* @__PURE__ */ jsx(SelectValue, {}) }),
            /* @__PURE__ */ jsxs(SelectContent, { children: [
              /* @__PURE__ */ jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\xE3o do modelo" }),
              model.variants.map((variant) => /* @__PURE__ */ jsx(SelectItem, { value: variant, children: variant }, variant))
            ] })
          ] }),
          issue && /* @__PURE__ */ jsx("p", { className: "text-xs text-destructive sm:col-span-2", children: issue })
        ] }),
        /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0", "aria-label": `Remover o fallback ${index + 1}`, onClick: onRemove, children: /* @__PURE__ */ jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })
      ] })
    }
  );
}

export {
  fallbackIssue,
  describeFallbacks,
  FallbackModelsField
};
