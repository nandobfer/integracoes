"use client";
import {
  ModelSearchPicker
} from "./chunk-7FR3SDO2.js";
import {
  FieldTrigger
} from "./chunk-VQLB5GLZ.js";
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

// src/integrations/ia/features/ai/components/model-picker/ModelVariantFields.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var DEFAULT_OPTION = "__default__";
function ModelVariantFields({ id, value, onChange, models, clearLabel, placeholder = "Modelo padr\xE3o do agente", disabled = false }) {
  const model = models.data?.find((item) => item.id === value.model);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Field, { id: `${id}-model`, label: "Modelo", error: models.isError ? apiErrorMessage(models.error, "N\xE3o foi poss\xEDvel listar os modelos") : void 0, children: /* @__PURE__ */ jsx(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsx(FieldTrigger, { id: `${id}-model`, placeholder, value: model ? model.name : value.model || void 0, disabled }),
        models,
        disabled,
        onPick: (item) => onChange({ model: item.id, variant: null }),
        matchTriggerWidth: true,
        footer: clearLabel && value.model ? /* @__PURE__ */ jsx("button", { type: "button", className: "w-full px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground", onClick: () => onChange({ model: null, variant: null }), children: clearLabel }) : void 0
      }
    ) }),
    model && model.variants.length > 0 && /* @__PURE__ */ jsx(Field, { id: `${id}-variant`, label: "Variante (racioc\xEDnio)", children: /* @__PURE__ */ jsxs(Select, { value: value.variant ?? DEFAULT_OPTION, disabled, onValueChange: (next) => onChange({ model: model.id, variant: next === DEFAULT_OPTION ? null : next }), children: [
      /* @__PURE__ */ jsx(SelectTrigger, { id: `${id}-variant`, className: "w-full", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
      /* @__PURE__ */ jsxs(SelectContent, { children: [
        /* @__PURE__ */ jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\xE3o do modelo" }),
        model.variants.map((variant) => /* @__PURE__ */ jsx(SelectItem, { value: variant, children: variant }, variant))
      ] })
    ] }) })
  ] });
}

export {
  ModelVariantFields
};
