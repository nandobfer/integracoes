"use client";
import {
  FieldTrigger
} from "./chunk-VQLB5GLZ.js";
import {
  SearchPicker
} from "./chunk-ISLY5CGQ.js";
import {
  useModelFavoritePicker
} from "./chunk-LYRJCMBM.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/components/ModelFields.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var DEFAULT_OPTION = "__default__";
function ModelOption({ model }) {
  return /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 flex-1 items-center gap-2", children: [
    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx("span", { className: "block truncate font-medium", children: model.name }),
      /* @__PURE__ */ jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })
    ] }),
    model.free && /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\xE1tis" })
  ] });
}
function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder = "Escolha o modelo", onPick }) {
  const favorites = useModelFavoritePicker(provider);
  const model = models.data?.find((item) => item.id === modelId);
  return /* @__PURE__ */ jsx(Field, { id, label: "Modelo", error: error ?? (models.isError ? apiErrorMessage(models.error, "N\xE3o foi poss\xEDvel listar os modelos") : void 0), children: /* @__PURE__ */ jsx(
    SearchPicker,
    {
      trigger: /* @__PURE__ */ jsx(FieldTrigger, { id, placeholder, invalid: Boolean(error), value: model ? model.name : modelId || void 0, disabled }),
      items: models.data ?? [],
      getKey: (item) => item.id,
      searchKeys: ["name", "id", "group"],
      renderItem: (item) => /* @__PURE__ */ jsx(ModelOption, { model: item }),
      ...favorites,
      onPick,
      loading: models.isLoading,
      disabled,
      matchTriggerWidth: true,
      placeholder: "Buscar modelo",
      searchLabel: "Buscar modelo",
      listLabel: "Modelos",
      emptyText: models.isError ? "N\xE3o foi poss\xEDvel listar os modelos" : "Nenhum modelo dispon\xEDvel",
      emptySearchText: "Nenhum modelo encontrado"
    }
  ) });
}
function VariantSelectField({ id, label, variants, value, onChange }) {
  return /* @__PURE__ */ jsx(Field, { id, label, children: /* @__PURE__ */ jsxs(Select, { value: value ?? DEFAULT_OPTION, onValueChange: (next) => onChange(next === DEFAULT_OPTION ? null : next), children: [
    /* @__PURE__ */ jsx(SelectTrigger, { id, className: "w-full", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
    /* @__PURE__ */ jsxs(SelectContent, { children: [
      /* @__PURE__ */ jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\xE3o do modelo" }),
      variants.map((variant) => /* @__PURE__ */ jsx(SelectItem, { value: variant, children: variant }, variant))
    ] })
  ] }) });
}

export {
  ModelOption,
  ModelPickerField,
  VariantSelectField
};
