"use client";
import {
  TemperatureInput
} from "./chunk-RQTY3CUO.js";
import {
  Textarea
} from "./chunk-ECMSNYW3.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  FORM_GRID_WIDE
} from "./chunk-FLCLNWN5.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/shared/PromptSamplingFields.tsx
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { getAiProvider } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var toNumberOrNull = (value) => value.trim() === "" ? null : Number(value);
function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }) {
  const errors = form.formState.errors;
  const provider = useWatch({ control: form.control, name: "provider" });
  const sampling = provider ? getAiProvider(provider).supportsSampling : false;
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: sampling && /* @__PURE__ */ jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2 }, className: "overflow-hidden", children: /* @__PURE__ */ jsxs("div", { className: FORM_GRID_WIDE, children: [
      /* @__PURE__ */ jsx(Field, { id: `${idPrefix}-temperature`, label: "Temperatura", error: errors.temperature?.message, children: /* @__PURE__ */ jsx(
        Controller,
        {
          control: form.control,
          name: "temperature",
          render: ({ field }) => /* @__PURE__ */ jsx(TemperatureInput, { id: `${idPrefix}-temperature`, value: field.value, onChange: field.onChange })
        }
      ) }),
      /* @__PURE__ */ jsx(Field, { id: `${idPrefix}-max-tokens`, label: "M\xE1ximo de tokens na resposta", error: errors.maxOutputTokens?.message, children: /* @__PURE__ */ jsx(
        Controller,
        {
          control: form.control,
          name: "maxOutputTokens",
          render: ({ field }) => /* @__PURE__ */ jsx(Input, { id: `${idPrefix}-max-tokens`, type: "number", step: "256", min: 256, placeholder: "Padr\xE3o do modelo", value: field.value ?? "", onChange: (event) => field.onChange(toNumberOrNull(event.target.value)) })
        }
      ) })
    ] }) }, "sampling") }),
    /* @__PURE__ */ jsxs(Field, { id: `${idPrefix}-instructions`, label: "Instru\xE7\xF5es (prompt de sistema)", error: errors.instructions?.message, children: [
      /* @__PURE__ */ jsx(Textarea, { id: `${idPrefix}-instructions`, rows: 7, className: "font-mono text-xs", ...form.register("instructions") }),
      /* @__PURE__ */ jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => form.setValue("instructions", defaultInstructions, { shouldDirty: true, shouldValidate: true }), children: [
        /* @__PURE__ */ jsx(RotateCcw, { className: "h-3.5 w-3.5", "aria-hidden": true }),
        " Restaurar padr\xE3o"
      ] }) })
    ] })
  ] });
}

export {
  PromptSamplingFieldsBlock
};
