"use client";
import {
  useCreateAiCustomProvider,
  useUpdateAiCustomProvider
} from "./chunk-TWHTUYSI.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./chunk-Y7LKQC6G.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/custom/CustomProviderDialog.tsx
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createAiCustomProviderSchema } from "@nandobfer/integracoes/modules/integrations/ia/custom/pure";
import { jsx, jsxs } from "react/jsx-runtime";
var price = (value) => value === "" || value === null || value === void 0 || Number.isNaN(value) ? void 0 : Number(value);
function CustomProviderDialog({ target, open, onOpenChange }) {
  const editing = target !== null;
  const create = useCreateAiCustomProvider();
  const update = useUpdateAiCustomProvider(target?.slug ?? "");
  const pending = create.isPending || update.isPending;
  const form = useForm({
    resolver: zodResolver(createAiCustomProviderSchema),
    mode: "onChange",
    defaultValues: { name: "", baseUrl: "", manualModels: [] }
  });
  const models = useFieldArray({ control: form.control, name: "manualModels" });
  const { errors } = form.formState;
  useEffect(() => {
    if (!open) return;
    form.reset(target ? { name: target.name, baseUrl: target.baseUrl, manualModels: target.manualModels.map((model) => ({ ...model })) } : { name: "", baseUrl: "", manualModels: [] });
  }, [open, target, form]);
  const submit = form.handleSubmit(async (values) => {
    const input = {
      name: values.name,
      baseUrl: values.baseUrl,
      manualModels: values.manualModels.map((model) => ({ id: model.id, ...model.label ? { label: model.label } : {}, inputUsdPerM: price(model.inputUsdPerM), outputUsdPerM: price(model.outputUsdPerM) }))
    };
    const done = editing ? await update.mutateAsync(input).then(() => true, () => false) : await create.mutateAsync(input).then(() => true, () => false);
    if (done) onOpenChange(false);
  });
  const onKeyDown = (event) => {
    if (event.key !== "Enter" || event.target.tagName === "TEXTAREA") return;
    event.preventDefault();
    event.stopPropagation();
    void submit();
  };
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(DialogContent, { className: "sm:max-w-2xl", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsx(DialogTitle, { children: editing ? `Editar \u201C${target.name}\u201D` : "Adicionar provedor customizado" }),
      /* @__PURE__ */ jsxs(DialogDescription, { children: [
        "Qualquer servidor compat\xEDvel com a API da OpenAI (Chat Completions). A lista de modelos vem de ",
        /* @__PURE__ */ jsxs("code", { children: [
          "GET ",
          "{URL base}",
          "/models"
        ] }),
        "; cadastre \xE0 m\xE3o os modelos que o servidor n\xE3o lista. As chaves de API ficam na p\xE1gina do provedor."
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "max-h-[60vh] space-y-4 overflow-y-auto pr-1", onKeyDown, children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsx(Field, { id: "custom-provider-name", label: "Nome *", error: errors.name?.message, children: /* @__PURE__ */ jsx(Input, { id: "custom-provider-name", placeholder: "Ex.: OpenRouter", autoFocus: true, ...form.register("name") }) }),
        /* @__PURE__ */ jsx(Field, { id: "custom-provider-url", label: "URL base *", error: errors.baseUrl?.message, children: /* @__PURE__ */ jsx(Input, { id: "custom-provider-url", placeholder: "https://api.exemplo.com/v1", spellCheck: false, ...form.register("baseUrl") }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold", children: "Modelos cadastrados \xE0 m\xE3o" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: "Pre\xE7os opcionais em US$ por 1M de tokens; sem pre\xE7o, o consumo mostra s\xF3 os tokens." })
          ] }),
          /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => models.append({ id: "" }), children: [
            /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }),
            "Adicionar modelo"
          ] })
        ] }),
        /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: models.fields.map((field, index) => /* @__PURE__ */ jsxs(
          motion.li,
          {
            initial: { opacity: 0, height: 0 },
            animate: { opacity: 1, height: "auto" },
            exit: { opacity: 0, height: 0 },
            transition: { duration: 0.18 },
            className: "grid items-end gap-2 rounded-md border p-2 sm:grid-cols-[2fr_2fr_1fr_1fr_auto]",
            "data-slot": "custom-model-row",
            children: [
              /* @__PURE__ */ jsx(Field, { id: `custom-model-id-${index}`, label: "Id do modelo *", error: errors.manualModels?.[index]?.id?.message, children: /* @__PURE__ */ jsx(Input, { id: `custom-model-id-${index}`, placeholder: "ex.: llama-3.1-70b", spellCheck: false, ...form.register(`manualModels.${index}.id`) }) }),
              /* @__PURE__ */ jsx(Field, { id: `custom-model-label-${index}`, label: "R\xF3tulo", children: /* @__PURE__ */ jsx(Input, { id: `custom-model-label-${index}`, placeholder: "Opcional", ...form.register(`manualModels.${index}.label`) }) }),
              /* @__PURE__ */ jsx(Field, { id: `custom-model-in-${index}`, label: "Entrada (US$)", error: errors.manualModels?.[index]?.inputUsdPerM?.message, children: /* @__PURE__ */ jsx(Input, { id: `custom-model-in-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.inputUsdPerM`, { setValueAs: price }) }) }),
              /* @__PURE__ */ jsx(Field, { id: `custom-model-out-${index}`, label: "Sa\xEDda (US$)", error: errors.manualModels?.[index]?.outputUsdPerM?.message, children: /* @__PURE__ */ jsx(Input, { id: `custom-model-out-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.outputUsdPerM`, { setValueAs: price }) }) }),
              /* @__PURE__ */ jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": `Remover o modelo ${index + 1}`, onClick: () => models.remove(index), children: /* @__PURE__ */ jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })
            ]
          },
          field.id
        )) }) }),
        models.fields.length === 0 && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: "Nenhum modelo manual: valem os modelos de /models." })
      ] })
    ] }),
    /* @__PURE__ */ jsxs(DialogFooter, { children: [
      /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: pending, children: "Cancelar" }),
      /* @__PURE__ */ jsxs(Button, { type: "button", className: "gap-1.5", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
        pending && /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
        editing ? "Salvar" : "Adicionar"
      ] })
    ] })
  ] }) });
}

export {
  CustomProviderDialog
};
