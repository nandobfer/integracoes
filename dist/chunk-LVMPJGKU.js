"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "./chunk-DKMMFIYU.js";
import {
  ModelSearchPicker
} from "./chunk-7FR3SDO2.js";
import {
  useAiModels
} from "./chunk-HRKLQQMV.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/integrations/ia/features/ai/components/model-picker/ModelOverridePicker.tsx
import { forwardRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, ChevronDown, Cpu } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var DEFAULT_VARIANT = "__default__";
var ModelTrigger = forwardRef(({ name, overridden, className, ...props }, ref) => /* @__PURE__ */ jsxs(Button, { ref, type: "button", variant: "outline", size: "sm", className: cn("h-8 max-w-full gap-1.5 text-xs", overridden && "border-primary/60 text-primary", className), ...props, children: [
  /* @__PURE__ */ jsx(Cpu, { className: "h-3.5 w-3.5 shrink-0", "aria-hidden": true }),
  /* @__PURE__ */ jsx("span", { className: "truncate", children: name }),
  /* @__PURE__ */ jsx(ChevronDown, { className: "h-3.5 w-3.5 shrink-0 opacity-50", "aria-hidden": true })
] }));
ModelTrigger.displayName = "ModelTrigger";
function ModelOverridePicker({ id, label, choice, disabled = false, onChange, models: provided, className }) {
  const own = useAiModels("opencode", !provided);
  const models = provided ?? own;
  const model = models.data?.find((item) => item.id === choice.model);
  const name = model?.name ?? choice.model ?? "Padr\xE3o do agente";
  const state = choice.overridden ? "trocado" : "padr\xE3o";
  const description = `${label}: ${name} (${state})`;
  const variantText = choice.variant ?? "padr\xE3o do modelo";
  return /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-0 items-center gap-1.5", className), children: [
    /* @__PURE__ */ jsx(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsx(ModelTrigger, { id, name, overridden: choice.overridden, "aria-label": `${description} \u2014 trocar o modelo`, title: `${description}. Trocar o modelo: vale a partir do pr\xF3ximo turno` }),
        models,
        disabled,
        align: "start",
        onPick: (item) => item.id !== choice.model && onChange({ model: item.id, variant: null }),
        footer: choice.overridden ? /* @__PURE__ */ jsx("button", { type: "button", className: "w-full px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground", onClick: () => onChange({ model: null, variant: null }), children: "Voltar ao padr\xE3o" }) : void 0
      }
    ),
    /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: model && model.variants.length > 0 && /* @__PURE__ */ jsx(motion.div, { initial: { opacity: 0, x: -4 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -4 }, transition: { duration: 0.16 }, className: "flex shrink-0 items-center", children: /* @__PURE__ */ jsxs(DropdownMenu, { children: [
      /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, disabled, children: /* @__PURE__ */ jsx(
        Button,
        {
          id: `${id}-variant`,
          type: "button",
          variant: "outline",
          size: "icon",
          className: cn("h-8 w-8 shrink-0", choice.variant && "border-primary/60 text-primary"),
          "aria-label": `Esfor\xE7o de racioc\xEDnio: ${variantText} \u2014 trocar`,
          title: `Esfor\xE7o de racioc\xEDnio: ${variantText}`,
          children: /* @__PURE__ */ jsx(Brain, { className: "h-3.5 w-3.5", "aria-hidden": true })
        }
      ) }),
      /* @__PURE__ */ jsxs(DropdownMenuContent, { align: "start", children: [
        /* @__PURE__ */ jsx(DropdownMenuLabel, { className: "text-xs", children: "Esfor\xE7o de racioc\xEDnio" }),
        /* @__PURE__ */ jsxs(DropdownMenuRadioGroup, { value: choice.variant ?? DEFAULT_VARIANT, onValueChange: (next) => onChange({ model: model.id, variant: next === DEFAULT_VARIANT ? null : next }), children: [
          /* @__PURE__ */ jsx(DropdownMenuRadioItem, { value: DEFAULT_VARIANT, children: "Padr\xE3o do modelo" }),
          model.variants.map((variant) => /* @__PURE__ */ jsx(DropdownMenuRadioItem, { value: variant, children: variant }, variant))
        ] })
      ] })
    ] }) }, "variant") })
  ] });
}

export {
  ModelOverridePicker
};
