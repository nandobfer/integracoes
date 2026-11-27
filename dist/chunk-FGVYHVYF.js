"use client";
import {
  FallbackModelsField
} from "./chunk-L3DV6JKL.js";
import {
  AiProviderTabs
} from "./chunk-4AUYEJTZ.js";
import {
  ModelPickerField,
  VariantSelectField
} from "./chunk-A5JXIW6P.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  FORM_GRID_WIDE
} from "./chunk-FLCLNWN5.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  useAiAgents,
  useAiModels
} from "./chunk-D47UUBFR.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/components/shared/ProviderModelCard.tsx
import { Controller, useWatch } from "react-hook-form";
import { getAiProvider } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
import { jsx, jsxs } from "react/jsx-runtime";
var DEFAULT_OPTION = "__default__";
var DEFAULT_NAMES = { provider: "provider", model: "model", agent: "agent", variant: "variant" };
function errorAt(errors, path) {
  const value = path.split(".").reduce((node, key) => node && typeof node === "object" ? node[key] : void 0, errors);
  return value && typeof value === "object" && "message" in value ? String(value.message ?? "") || void 0 : void 0;
}
function ProviderModelCard({ form, providers, onProviderChange, fixedProvider, names = DEFAULT_NAMES, hideAgent = false, idPrefix = "ai", fallbacksName }) {
  const cardForm = form;
  const errors = cardForm.formState.errors;
  const watchedProvider = useWatch({ control: cardForm.control, name: names.provider });
  const provider = fixedProvider ?? watchedProvider ?? null;
  const modelId = useWatch({ control: cardForm.control, name: names.model });
  const variantId = useWatch({ control: cardForm.control, name: names.variant });
  const def = provider ? getAiProvider(provider) : null;
  const models = useAiModels(provider);
  const agents = useAiAgents(def?.supportsAgent === true && !hideAgent);
  const model = models.data?.find((item) => item.id === modelId);
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Provedor e modelo" }),
      /* @__PURE__ */ jsx(CardDescription, { children: "S\xF3 os provedores conectados podem ser escolhidos. Configure e teste-os na aba Provedores." })
    ] }),
    /* @__PURE__ */ jsxs(CardContent, { className: "space-y-5", children: [
      !fixedProvider && /* @__PURE__ */ jsx(Field, { id: `${idPrefix}-provider`, label: "Provedor", error: errorAt(errors, names.provider), children: /* @__PURE__ */ jsx(
        AiProviderTabs,
        {
          id: `${idPrefix}-provider`,
          providers,
          allowed: providers.map((item) => item.id),
          value: provider,
          onChange: (next) => onProviderChange?.(next),
          emptyText: "Nenhum provedor conectado: configure e teste um provedor na aba Provedores."
        }
      ) }),
      /* @__PURE__ */ jsxs("div", { className: FORM_GRID_WIDE, children: [
        /* @__PURE__ */ jsx(
          ModelPickerField,
          {
            id: `${idPrefix}-model`,
            provider,
            models,
            modelId,
            error: errorAt(errors, names.model),
            disabled: !provider,
            placeholder: provider ? "Escolha o modelo" : "Escolha o provedor primeiro",
            onPick: (item) => {
              cardForm.setValue(names.model, item.id, { shouldDirty: true, shouldValidate: true });
              cardForm.setValue(names.variant, null, { shouldDirty: true });
            }
          }
        ),
        def && model && model.variants.length > 0 && /* @__PURE__ */ jsx(
          Controller,
          {
            control: cardForm.control,
            name: names.variant,
            render: ({ field }) => /* @__PURE__ */ jsx(VariantSelectField, { id: `${idPrefix}-variant`, label: def.variantLabel, variants: model.variants, value: field.value ?? null, onChange: field.onChange })
          }
        ),
        def?.supportsAgent && !hideAgent && /* @__PURE__ */ jsx(Field, { id: `${idPrefix}-agent`, label: "Agente do OpenCode", error: agents.isError ? apiErrorMessage(agents.error, "N\xE3o foi poss\xEDvel listar os agentes") : void 0, children: /* @__PURE__ */ jsx(
          Controller,
          {
            control: cardForm.control,
            name: names.agent,
            render: ({ field }) => /* @__PURE__ */ jsxs(Select, { value: field.value ?? DEFAULT_OPTION, onValueChange: (value) => field.onChange(value === DEFAULT_OPTION ? null : value), children: [
              /* @__PURE__ */ jsx(SelectTrigger, { id: `${idPrefix}-agent`, className: "w-full", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
              /* @__PURE__ */ jsxs(SelectContent, { children: [
                /* @__PURE__ */ jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\xE3o do servidor" }),
                (agents.data ?? []).map((agent) => /* @__PURE__ */ jsx(SelectItem, { value: agent.id, children: agent.name }, agent.id))
              ] })
            ] })
          }
        ) })
      ] }),
      fallbacksName && provider === "opencode" && /* @__PURE__ */ jsx(
        Controller,
        {
          control: cardForm.control,
          name: fallbacksName,
          render: ({ field }) => /* @__PURE__ */ jsx(
            FallbackModelsField,
            {
              id: `${idPrefix}-fallbacks`,
              value: field.value ?? [],
              onChange: (next) => cardForm.setValue(fallbacksName, next, { shouldDirty: true, shouldValidate: true }),
              models,
              primary: { model: modelId || null, variant: variantId ?? null }
            }
          )
        }
      )
    ] })
  ] });
}

export {
  ProviderModelCard
};
