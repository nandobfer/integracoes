"use client";
"use client";
import {
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  IntegrationTestDialog,
  Skeleton,
  TableAction,
  useIntegrationStatusLive
} from "../chunk-YSTI3UWZ.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DetailActions,
  DetailHeader,
  FORM_GRID,
  FORM_GRID_WIDE,
  GeneralCard,
  INTEGRATIONS_QUERY_KEY,
  Input,
  IntegrationStatusDot,
  IntegrationTabs,
  Label,
  OptionTabs,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PublicFieldsCard,
  SCHEDULE_TIMEZONE,
  SecretFieldsCard,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  acquireChannel,
  apiErrorMessage,
  appChannel,
  buttonVariants,
  cn,
  formatLogTimestamp,
  integrationsApi,
  isCardManagedField,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi,
  useIntegrationTab,
  useIntegrations,
  useIntegrationsRegistry,
  usePortalContainer
} from "../chunk-CRBQ7IY3.js";
import {
  defineIntegrationClient
} from "../chunk-YPY36ZQM.js";

// src/integrations/ia/features/ai/components/AiEditorForm.tsx
import { useMemo, useState as useState2 } from "react";
import { motion as motion4 } from "framer-motion";
import { BrainCircuit } from "lucide-react";

// src/integrations/ia/features/ai/components/AiProvidersTab.tsx
import { useState } from "react";
import Link from "next/link.js";
import { motion as motion3 } from "framer-motion";
import { ChevronRight, Plus as Plus2 } from "lucide-react";

// src/react/feedback/ErrorState.tsx
import { motion } from "framer-motion";
import { AlertTriangle, RotateCw } from "lucide-react";

// src/react/motion/presets.ts
var DURATION = { fast: 0.15, base: 0.2, slow: 0.3 };
var easeOut = { duration: DURATION.base, ease: "easeOut" };
var fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, y: -6, transition: { duration: DURATION.fast } }
};
var listItem = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, x: -8, transition: { duration: DURATION.fast } }
};
var tabSwap = {
  hidden: { opacity: 0, x: 12 },
  visible: { opacity: 1, x: 0, transition: easeOut },
  exit: { opacity: 0, x: -12, transition: { duration: DURATION.fast } }
};
var shakeOnError = { x: [0, -6, 6, -4, 4, 0], transition: { duration: DURATION.slow } };

// src/react/feedback/ErrorState.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function ErrorState({
  title = "N\xE3o foi poss\xEDvel carregar os dados",
  description = "Verifique sua conex\xE3o e tente novamente.",
  onRetry
}) {
  return /* @__PURE__ */ jsxs(
    motion.div,
    {
      variants: fadeUp,
      initial: "hidden",
      animate: "visible",
      role: "alert",
      className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center",
      children: [
        /* @__PURE__ */ jsx("div", { className: "rounded-full bg-destructive/10 p-3", children: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-6 w-6 text-destructive", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs("div", { className: "max-w-sm space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-foreground", children: title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: description })
        ] }),
        onRetry && /* @__PURE__ */ jsxs(Button, { size: "sm", variant: "outline", onClick: onRetry, children: [
          /* @__PURE__ */ jsx(RotateCw, { className: "mr-2 h-3.5 w-3.5", "aria-hidden": true }),
          "Tentar novamente"
        ] })
      ]
    }
  );
}

// src/integrations/ia/features/ai/hooks/useAiCustomProviders.ts
import { useEffect } from "react";
import { useMutation, useQuery as useQuery2, useQueryClient as useQueryClient2 } from "@tanstack/react-query";
import { toast as toast2 } from "sonner";

// src/integrations/ia/ai/providers.ts
var AI_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
var AI_CUSTOM_PROVIDER_PREFIX = "custom-";
var AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_";
var AI_CUSTOM_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
function isCustomAiProviderId(value) {
  return value.startsWith(AI_CUSTOM_PROVIDER_PREFIX) && AI_CUSTOM_SLUG_PATTERN.test(value.slice(AI_CUSTOM_PROVIDER_PREFIX.length));
}
var customAiProviderId = (slug) => `${AI_CUSTOM_PROVIDER_PREFIX}${slug}`;
var customAiIntegrationId = (slug) => `${AI_CUSTOM_INTEGRATION_PREFIX}${slug}`;
var customSlugOf = (id) => id.slice(AI_CUSTOM_PROVIDER_PREFIX.length);
function customSlugOfIntegration(integrationId) {
  if (!integrationId.startsWith(AI_CUSTOM_INTEGRATION_PREFIX)) return null;
  const slug = integrationId.slice(AI_CUSTOM_INTEGRATION_PREFIX.length);
  return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : null;
}
var AI_PROVIDERS = [
  { id: "opencode", integrationId: "ai_opencode", name: "OpenCode", supportsTextGeneration: true, supportsSampling: false, supportsAgent: true, variantLabel: "Variante" },
  { id: "gemini", integrationId: "ai_gemini", name: "Gemini", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio (thinking)" },
  { id: "anthropic", integrationId: "ai_anthropic", name: "Anthropic", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio" },
  { id: "openai", integrationId: "ai_openai", name: "OpenAI", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  { id: "deepseek", integrationId: "ai_deepseek", name: "DeepSeek", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Racioc\xEDnio" },
  // Só inferência pela API do Go (assinatura OpenCode Go): não abre sessão no host nem roda agente.
  { id: "opencode-go", integrationId: "ai_opencode_go", name: "OpenCode Go", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  // Provider API do Command Code (OPE-190): só inferência por API, sem sessão no host nem agente.
  { id: "command-code", integrationId: "ai_command_code", name: "Command Code", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esfor\xE7o de racioc\xEDnio" },
  { id: "jev", integrationId: "ai_jev", name: "JEV", supportsTextGeneration: false, supportsSampling: false, supportsAgent: false, variantLabel: "Variante" }
];
var knownCustomNames = /* @__PURE__ */ new Map();
function setKnownCustomAiProviders(list) {
  knownCustomNames.clear();
  for (const item of list) knownCustomNames.set(item.slug, item.name);
}
function customProviderDef(id) {
  const slug = customSlugOf(id);
  return {
    id,
    integrationId: customAiIntegrationId(slug),
    name: knownCustomNames.get(slug) ?? slug,
    supportsTextGeneration: true,
    supportsSampling: true,
    supportsAgent: false,
    variantLabel: "Esfor\xE7o de racioc\xEDnio"
  };
}
function getAiProvider(id) {
  if (isCustomAiProviderId(id)) return customProviderDef(id);
  return AI_PROVIDERS.find((provider) => provider.id === id);
}
function aiProviderOfIntegration(integrationId) {
  const slug = customSlugOfIntegration(integrationId);
  if (slug) return customProviderDef(customAiProviderId(slug));
  return AI_PROVIDERS.find((provider) => provider.integrationId === integrationId);
}

// src/integrations/ia/custom/pure.ts
import { z } from "zod";
var AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider";
var AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated";
var AI_CUSTOM_NAME_MAX = 60;
var AI_CUSTOM_MODELS_MAX = 100;
var price = z.number({ message: "Informe um n\xFAmero" }).min(0, "O pre\xE7o n\xE3o pode ser negativo").max(1e5, "Pre\xE7o alto demais").optional();
var aiCustomModelSchema = z.object({
  id: z.string().trim().min(1, "Informe o id do modelo").max(200, "Use no m\xE1ximo 200 caracteres"),
  label: z.string().trim().max(120, "Use no m\xE1ximo 120 caracteres").optional(),
  inputUsdPerM: price,
  outputUsdPerM: price
});
var baseUrl = z.string().trim().min(1, "Informe a URL base").refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, "Informe uma URL http(s) v\xE1lida (ex.: https://api.exemplo.com/v1)").transform((value) => value.replace(/\/+$/, ""));
var name = z.string().trim().min(1, "Informe um nome").max(AI_CUSTOM_NAME_MAX, `Use no m\xE1ximo ${AI_CUSTOM_NAME_MAX} caracteres`);
var manualModels = z.array(aiCustomModelSchema).max(AI_CUSTOM_MODELS_MAX, `No m\xE1ximo ${AI_CUSTOM_MODELS_MAX} modelos`).superRefine((models, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  models.forEach((model, index) => {
    if (seen.has(model.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: "Modelo repetido" });
    seen.add(model.id);
  });
});
var createAiCustomProviderSchema = z.object({ name, baseUrl, manualModels: manualModels.default([]) });
var updateAiCustomProviderSchema = z.object({ name: name.optional(), baseUrl: baseUrl.optional(), manualModels: manualModels.optional() });

// src/integrations/ia/features/ai/hooks/useAi.ts
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
var AI_QUERY_KEY = "ai";
var key = (...parts) => [AI_QUERY_KEY, ...parts];
var get = async (path) => unwrapApi((await integrationsApi().get(path)).data);
function toProviderStatuses(integrations, includeAll = false) {
  return AI_PROVIDERS.filter((provider) => includeAll || provider.supportsTextGeneration).map((provider) => {
    const item = integrations.find((integration) => integration.id === provider.integrationId);
    const configured = item?.configured === true;
    return {
      id: provider.id,
      integrationId: provider.integrationId,
      name: provider.name,
      configured,
      connected: configured && (item?.health.status === "ok" || item?.health.status === "warn")
    };
  });
}
function useAiProviderStatuses(includeAll = false) {
  const query = useIntegrations();
  return { ...query, providers: toProviderStatuses(query.data ?? [], includeAll) };
}
var useAiModels = (provider, enabled = true, kind = "chat") => useQuery({
  queryKey: kind === "chat" ? key("models", provider) : key("models", provider, kind),
  queryFn: () => get(`/ai/providers/${provider}/models${kind === "chat" ? "" : `?kind=${kind}`}`),
  enabled: enabled && provider !== null,
  staleTime: 2 * 6e4,
  retry: false
});
function useRefreshAiModels(provider) {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery({ queryKey: key("models", provider), queryFn: () => get(`/ai/providers/${provider}/models?refresh=1`) }).catch((error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar os modelos")));
}
var useAiAgents = (enabled) => useQuery({ queryKey: key("agents"), queryFn: () => get("/ai/agents"), enabled, staleTime: 2 * 6e4, retry: false });
var useAiSkills = (enabled) => useQuery({ queryKey: key("skills"), queryFn: () => get("/ai/skills"), enabled, staleTime: 2 * 6e4, retry: false });
function useRefreshAiSkills() {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery({ queryKey: key("skills"), queryFn: () => get("/ai/skills?refresh=1") }).catch((error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar as skills")));
}

// src/integrations/ia/features/ai/hooks/useAiCustomProviders.ts
var AI_CUSTOM_PROVIDERS_KEY = [AI_QUERY_KEY, "custom-providers"];
function invalidateAll(queryClient) {
  void queryClient.invalidateQueries({ queryKey: AI_CUSTOM_PROVIDERS_KEY });
  void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
function useAiCustomProviders() {
  return useQuery2({
    queryKey: AI_CUSTOM_PROVIDERS_KEY,
    queryFn: async () => {
      const list = unwrapApi((await integrationsApi().get("/ai/custom-providers")).data);
      setKnownCustomAiProviders(list);
      return list;
    },
    staleTime: 3e4
  });
}
function useCreateAiCustomProvider() {
  const queryClient = useQueryClient2();
  return useMutation({
    mutationFn: async (input) => unwrapApi((await integrationsApi().post("/ai/custom-providers", input)).data),
    onSuccess: (created) => {
      toast2.success(`Provedor \u201C${created.name}\u201D adicionado`);
      invalidateAll(queryClient);
    },
    onError: (error) => toast2.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel adicionar o provedor"))
  });
}
function useUpdateAiCustomProvider(slug) {
  const queryClient = useQueryClient2();
  return useMutation({
    mutationFn: async (input) => unwrapApi((await integrationsApi().patch(`/ai/custom-providers/${slug}`, input)).data),
    onSuccess: () => {
      toast2.success("Provedor atualizado");
      invalidateAll(queryClient);
    },
    onError: (error) => toast2.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel salvar o provedor"))
  });
}
function useDeleteAiCustomProvider(slug) {
  const queryClient = useQueryClient2();
  return useMutation({
    mutationFn: async () => unwrapApi((await integrationsApi().delete(`/ai/custom-providers/${slug}`)).data),
    onSuccess: () => {
      toast2.success("Provedor exclu\xEDdo");
      invalidateAll(queryClient);
    },
    onError: (error) => toast2.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel excluir o provedor"))
  });
}
function useAiCustomProvidersRealtime() {
  const queryClient = useQueryClient2();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const handler = () => invalidateAll(queryClient);
    channel.bind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
      releaseChannel(name3);
    };
  }, [queryClient]);
}

// src/integrations/ia/features/ai/components/custom/CustomProviderDialog.tsx
import { useEffect as useEffect2 } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion as motion2 } from "framer-motion";
import { Loader2, Plus, Trash2 } from "lucide-react";

// src/react/ui/field.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function Field({ id, label, error, children, className }) {
  return /* @__PURE__ */ jsxs2("div", { className: className ?? "space-y-1.5", children: [
    /* @__PURE__ */ jsx2(Label, { htmlFor: id, className: "text-xs font-semibold", children: label }),
    children,
    error && /* @__PURE__ */ jsx2("p", { role: "alert", className: "text-xs text-destructive", children: error })
  ] });
}

// src/integrations/ia/features/ai/components/custom/CustomProviderDialog.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var price2 = (value) => value === "" || value === null || value === void 0 || Number.isNaN(value) ? void 0 : Number(value);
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
  useEffect2(() => {
    if (!open) return;
    form.reset(target ? { name: target.name, baseUrl: target.baseUrl, manualModels: target.manualModels.map((model) => ({ ...model })) } : { name: "", baseUrl: "", manualModels: [] });
  }, [open, target, form]);
  const submit = form.handleSubmit(async (values) => {
    const input = {
      name: values.name,
      baseUrl: values.baseUrl,
      manualModels: values.manualModels.map((model) => ({ id: model.id, ...model.label ? { label: model.label } : {}, inputUsdPerM: price2(model.inputUsdPerM), outputUsdPerM: price2(model.outputUsdPerM) }))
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
  return /* @__PURE__ */ jsx3(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs3(DialogContent, { className: "sm:max-w-2xl", children: [
    /* @__PURE__ */ jsxs3(DialogHeader, { children: [
      /* @__PURE__ */ jsx3(DialogTitle, { children: editing ? `Editar \u201C${target.name}\u201D` : "Adicionar provedor customizado" }),
      /* @__PURE__ */ jsxs3(DialogDescription, { children: [
        "Qualquer servidor compat\xEDvel com a API da OpenAI (Chat Completions). A lista de modelos vem de ",
        /* @__PURE__ */ jsxs3("code", { children: [
          "GET ",
          "{URL base}",
          "/models"
        ] }),
        "; cadastre \xE0 m\xE3o os modelos que o servidor n\xE3o lista. As chaves de API ficam na p\xE1gina do provedor."
      ] })
    ] }),
    /* @__PURE__ */ jsxs3("div", { className: "max-h-[60vh] space-y-4 overflow-y-auto pr-1", onKeyDown, children: [
      /* @__PURE__ */ jsxs3("div", { className: "grid gap-4 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsx3(Field, { id: "custom-provider-name", label: "Nome *", error: errors.name?.message, children: /* @__PURE__ */ jsx3(Input, { id: "custom-provider-name", placeholder: "Ex.: OpenRouter", autoFocus: true, ...form.register("name") }) }),
        /* @__PURE__ */ jsx3(Field, { id: "custom-provider-url", label: "URL base *", error: errors.baseUrl?.message, children: /* @__PURE__ */ jsx3(Input, { id: "custom-provider-url", placeholder: "https://api.exemplo.com/v1", spellCheck: false, ...form.register("baseUrl") }) })
      ] }),
      /* @__PURE__ */ jsxs3("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxs3("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxs3("div", { children: [
            /* @__PURE__ */ jsx3("p", { className: "text-xs font-semibold", children: "Modelos cadastrados \xE0 m\xE3o" }),
            /* @__PURE__ */ jsx3("p", { className: "text-xs text-muted-foreground", children: "Pre\xE7os opcionais em US$ por 1M de tokens; sem pre\xE7o, o consumo mostra s\xF3 os tokens." })
          ] }),
          /* @__PURE__ */ jsxs3(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => models.append({ id: "" }), children: [
            /* @__PURE__ */ jsx3(Plus, { className: "h-4 w-4", "aria-hidden": true }),
            "Adicionar modelo"
          ] })
        ] }),
        /* @__PURE__ */ jsx3("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx3(AnimatePresence, { initial: false, children: models.fields.map((field, index) => /* @__PURE__ */ jsxs3(
          motion2.li,
          {
            initial: { opacity: 0, height: 0 },
            animate: { opacity: 1, height: "auto" },
            exit: { opacity: 0, height: 0 },
            transition: { duration: 0.18 },
            className: "grid items-end gap-2 rounded-md border p-2 sm:grid-cols-[2fr_2fr_1fr_1fr_auto]",
            "data-slot": "custom-model-row",
            children: [
              /* @__PURE__ */ jsx3(Field, { id: `custom-model-id-${index}`, label: "Id do modelo *", error: errors.manualModels?.[index]?.id?.message, children: /* @__PURE__ */ jsx3(Input, { id: `custom-model-id-${index}`, placeholder: "ex.: llama-3.1-70b", spellCheck: false, ...form.register(`manualModels.${index}.id`) }) }),
              /* @__PURE__ */ jsx3(Field, { id: `custom-model-label-${index}`, label: "R\xF3tulo", children: /* @__PURE__ */ jsx3(Input, { id: `custom-model-label-${index}`, placeholder: "Opcional", ...form.register(`manualModels.${index}.label`) }) }),
              /* @__PURE__ */ jsx3(Field, { id: `custom-model-in-${index}`, label: "Entrada (US$)", error: errors.manualModels?.[index]?.inputUsdPerM?.message, children: /* @__PURE__ */ jsx3(Input, { id: `custom-model-in-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.inputUsdPerM`, { setValueAs: price2 }) }) }),
              /* @__PURE__ */ jsx3(Field, { id: `custom-model-out-${index}`, label: "Sa\xEDda (US$)", error: errors.manualModels?.[index]?.outputUsdPerM?.message, children: /* @__PURE__ */ jsx3(Input, { id: `custom-model-out-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.outputUsdPerM`, { setValueAs: price2 }) }) }),
              /* @__PURE__ */ jsx3(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": `Remover o modelo ${index + 1}`, onClick: () => models.remove(index), children: /* @__PURE__ */ jsx3(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })
            ]
          },
          field.id
        )) }) }),
        models.fields.length === 0 && /* @__PURE__ */ jsx3("p", { className: "text-xs text-muted-foreground", children: "Nenhum modelo manual: valem os modelos de /models." })
      ] })
    ] }),
    /* @__PURE__ */ jsxs3(DialogFooter, { children: [
      /* @__PURE__ */ jsx3(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: pending, children: "Cancelar" }),
      /* @__PURE__ */ jsxs3(Button, { type: "button", className: "gap-1.5", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
        pending && /* @__PURE__ */ jsx3(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
        editing ? "Salvar" : "Adicionar"
      ] })
    ] })
  ] }) });
}

// src/integrations/ia/features/ai/components/AiProvidersTab.tsx
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
function AiProvidersTab() {
  const registry = useIntegrationsRegistry();
  const { data = [], isLoading, isError, refetch } = useIntegrations();
  const providers = data.filter((integration) => integration.parent === "ai");
  const [testing, setTesting] = useState(null);
  const [adding, setAdding] = useState(false);
  useIntegrationStatusLive(providers.map((provider) => provider.id));
  useAiCustomProvidersRealtime();
  return /* @__PURE__ */ jsxs4(Card, { children: [
    /* @__PURE__ */ jsxs4(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs4("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx4(CardTitle, { className: "text-base", children: "Provedores" }),
        /* @__PURE__ */ jsx4(CardDescription, { children: "Configure cada provedor na pr\xF3pria p\xE1gina. As features escolhem entre os provedores conectados." })
      ] }),
      /* @__PURE__ */ jsxs4(Button, { type: "button", size: "sm", className: "shrink-0 gap-1.5", onClick: () => setAdding(true), children: [
        /* @__PURE__ */ jsx4(Plus2, { className: "h-4 w-4", "aria-hidden": true }),
        "Adicionar provedor customizado"
      ] })
    ] }),
    /* @__PURE__ */ jsx4(CardContent, { className: "p-0", children: isLoading ? /* @__PURE__ */ jsxs4("div", { className: "space-y-2 p-4", children: [
      /* @__PURE__ */ jsx4(Skeleton, { className: "h-14 w-full" }),
      /* @__PURE__ */ jsx4(Skeleton, { className: "h-14 w-full" })
    ] }) : isError ? /* @__PURE__ */ jsx4(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar os provedores", description: "Tente novamente.", onRetry: () => void refetch() }) : /* @__PURE__ */ jsx4(motion3.ul, { initial: "hidden", animate: "visible", variants: { visible: { transition: { staggerChildren: 0.05 } } }, className: "divide-y border-t", children: providers.map((provider) => /* @__PURE__ */ jsxs4(motion3.li, { variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }, transition: { duration: 0.2 }, className: "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50", children: [
      /* @__PURE__ */ jsx4(IntegrationStatusDot, { health: provider.health }),
      /* @__PURE__ */ jsxs4(Link, { href: registry.path(provider.id), className: "group flex min-w-0 flex-1 items-center gap-3", children: [
        /* @__PURE__ */ jsxs4("span", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxs4("span", { className: "flex items-center gap-2 font-medium", children: [
            provider.name,
            !provider.configured && /* @__PURE__ */ jsx4(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", children: "N\xE3o configurado" })
          ] }),
          /* @__PURE__ */ jsx4("span", { className: "block truncate text-xs text-muted-foreground", title: provider.description, children: provider.description })
        ] }),
        /* @__PURE__ */ jsx4(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })
      ] }),
      /* @__PURE__ */ jsx4(TableAction, { type: "test", onClick: () => setTesting(provider.id) })
    ] }, provider.id)) }) }),
    /* @__PURE__ */ jsx4(IntegrationTestDialog, { integrationId: testing, onOpenChange: (open) => !open && setTesting(null) }),
    /* @__PURE__ */ jsx4(CustomProviderDialog, { target: null, open: adding, onOpenChange: setAdding })
  ] });
}

// src/integrations/ia/features/ai/components/AiEditorForm.tsx
import { Fragment, jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
var AI_PROVIDERS_TAB_ID = "provedores";
var noop = () => void 0;
function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }) {
  useHubEffects();
  const [tabDirty, setTabDirty] = useState2(false);
  const [resetKey, setResetKey] = useState2(0);
  const tabDefs = useMemo(() => [{ id: AI_PROVIDERS_TAB_ID, label: "Provedores", icon: BrainCircuit }, ...tabs.map(({ id, label, icon }) => ({ id, label, icon }))], [tabs]);
  const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(
    tabIds,
    AI_PROVIDERS_TAB_ID,
    dirty || tabDirty,
    () => {
      onUndo();
      setTabDirty(false);
      setResetKey((value) => value + 1);
    },
    void 0,
    aliases
  );
  return /* @__PURE__ */ jsxs5(
    motion4.form,
    {
      initial: { opacity: 0, x: -24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "flex min-w-0 flex-col gap-6",
      onSubmit: (event) => {
        event.preventDefault();
        if (tab === AI_PROVIDERS_TAB_ID && dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx5(DetailHeader, { def, data, hasAnySecret: false }),
        /* @__PURE__ */ jsxs5(IntegrationTabs, { tabs: tabDefs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es de Intelig\xEAncia Artificial", children: [
          tab === AI_PROVIDERS_TAB_ID && /* @__PURE__ */ jsxs5(Fragment, { children: [
            /* @__PURE__ */ jsx5(AiProvidersTab, {}),
            /* @__PURE__ */ jsx5(GeneralCard, { draft, setDraft }),
            /* @__PURE__ */ jsx5(DetailActions, { dirty, pending, onUndo })
          ] }),
          tabs.map(({ id, component: Tab }) => tab === id ? /* @__PURE__ */ jsx5(Tab, { onDirtyChange: setTabDirty }, `${id}-${resetKey}`) : null)
        ] })
      ]
    },
    "form"
  );
}

// src/integrations/ia/features/ai/components/AiProviderEditorForm.tsx
import { useMemo as useMemo10 } from "react";
import { motion as motion18 } from "framer-motion";
import { BarChart3 as BarChart33, Cpu as Cpu2, Settings2 } from "lucide-react";

// src/integrations/ia/config.ts
var appName = "app";
var keyRingNotes = {};
function aiKeyRingNote(provider) {
  return keyRingNotes[provider];
}
function aiAppName() {
  return appName;
}

// src/integrations/ia/features/ai/api-keys.ts
import { z as z2 } from "zod";
var AI_API_KEY_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
function isAiApiKeyProviderId(value) {
  return AI_API_KEY_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
var AI_BILLING_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
function hasKeyBilling(provider) {
  return AI_BILLING_PROVIDER_IDS.includes(provider) || isCustomAiProviderId(provider);
}
var AI_API_KEY_NAME_MAX = 60;
var AI_API_KEY_SECRET_MAX = 4096;
var name2 = z2.string().trim().min(1, "Informe um nome para a chave").max(AI_API_KEY_NAME_MAX, `Use no m\xE1ximo ${AI_API_KEY_NAME_MAX} caracteres`);
var secret = z2.string().trim().min(1, "Cole o segredo da chave de API").max(AI_API_KEY_SECRET_MAX, "Segredo longo demais");
var createAiApiKeySchema = z2.object({ name: name2, secret });
var renameAiApiKeySchema = z2.object({ name: name2 });
var replaceAiApiKeySecretSchema = z2.object({ secret });
var updateAiApiKeySchema = z2.object({ name: name2.optional(), secret: secret.optional() }).refine((input) => input.name !== void 0 || input.secret !== void 0, { message: "Informe o nome ou o novo segredo" });
var aiApiKeySelectionSchema = z2.object({ selected: z2.boolean({ error: "Informe se a chave fica em uso" }) });
var AI_PROVIDER_KEYS_UPDATED_EVENT = "ai-provider-keys-updated";

// src/integrations/ia/features/ai/provider-usage.ts
import { endOfDay, isValid, parseISO, startOfDay } from "date-fns";
import { z as z3 } from "zod";

// src/integrations/ia/features/ai/usage-key-filter.ts
var USAGE_KEY_ALL = "all";
var USAGE_KEY_NONE = "none";
var USAGE_KEY_REMOVED = "removed";
var API_KEY_ID_PATTERN = /^key_[a-f0-9]{18}$/;
var USAGE_KEY_PATTERN = /^(all|none|removed|key_[a-f0-9]{18})$/;
function isUsageKeyValue(value) {
  return USAGE_KEY_PATTERN.test(value);
}
function usageKeyOptions(keys) {
  return [
    { value: USAGE_KEY_ALL, label: "Todas as chaves" },
    ...keys.map((key2) => ({ value: key2.id, label: key2.active ? `${key2.name} (em uso)` : key2.name })),
    { value: USAGE_KEY_NONE, label: "Sem chave identificada (hist\xF3rico)" },
    { value: USAGE_KEY_REMOVED, label: "Chaves removidas" }
  ];
}
function resolveUsageKey(value, keys) {
  if (!value || !isUsageKeyValue(value)) return USAGE_KEY_ALL;
  if (API_KEY_ID_PATTERN.test(value) && keys && !keys.some((key2) => key2.id === value)) return USAGE_KEY_ALL;
  return value;
}

// src/integrations/ia/features/ai/provider-usage.ts
var optionalDate = z3.preprocess((value) => value === "" || value === null ? void 0 : value, z3.iso.datetime({ offset: true, error: "Data inv\xE1lida" }).optional());
var optionalKey = z3.preprocess(
  (value) => value === "" || value === null ? void 0 : value,
  z3.string().regex(USAGE_KEY_PATTERN, "Chave de API inv\xE1lida").optional()
);
var usageQuerySchema = z3.object({ from: optionalDate, to: optionalDate, apiKey: optionalKey }).refine(
  (query) => !query.from || !query.to || new Date(query.from) <= new Date(query.to),
  { message: "O in\xEDcio do per\xEDodo deve ser anterior ao fim", path: ["to"] }
);
function usageRangeQuery(from, to) {
  const convert = (value, end2) => {
    if (!value) return void 0;
    const date = parseISO(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !isValid(date)) return null;
    return (end2 ? endOfDay(date) : startOfDay(date)).toISOString();
  };
  const start = convert(from, false);
  const end = convert(to, true);
  if (start === null || end === null) return null;
  const parsed = usageQuerySchema.safeParse({ from: start, to: end });
  return parsed.success ? parsed.data : null;
}
function withUsageKey(query, apiKey) {
  if (!query) return null;
  return apiKey && apiKey !== USAGE_KEY_ALL ? { ...query, apiKey } : query;
}
var USAGE_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
function isUsageProviderId(value) {
  return USAGE_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
var USAGE_PROVIDERS_WITH_COST = ["opencode-go"];
function usageProviderReportsCost(value) {
  return USAGE_PROVIDERS_WITH_COST.includes(value) || isCustomAiProviderId(value);
}
var UNITS = [
  { divisor: 1e12, suffix: "T" },
  { divisor: 1e9, suffix: "B" },
  { divisor: 1e6, suffix: "M" },
  { divisor: 1e3, suffix: "k" }
];
var compact = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
function formatTokensCompact(value) {
  const unit = UNITS.find((candidate) => Math.abs(value) >= candidate.divisor);
  if (!unit) return compact.format(value);
  const scaled = value / unit.divisor;
  const index = UNITS.indexOf(unit);
  if (index > 0 && Math.abs(Number(scaled.toFixed(3))) >= 1e3) {
    return `${compact.format(scaled / 1e3)}${UNITS[index - 1].suffix}`;
  }
  return `${compact.format(scaled)}${unit.suffix}`;
}
var formatTokens = (value) => new Intl.NumberFormat("pt-BR").format(value);
var formatUsd = (value) => new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 9
}).format(value);

// src/integrations/ia/features/ai/components/api-keys/ApiKeysCard.tsx
import { useState as useState5 } from "react";
import { AnimatePresence as AnimatePresence3 } from "framer-motion";
import { Info, KeyRound, Plus as Plus3 } from "lucide-react";

// src/react/list/ActiveItemRow.tsx
import { motion as motion5 } from "framer-motion";
import { Check, Pencil, Trash2 as Trash22 } from "lucide-react";
import { jsx as jsx6, jsxs as jsxs6 } from "react/jsx-runtime";
var ACTIVE_ITEM_ROW_SKELETON_CLASS = "h-[62px] w-full rounded-lg";
var stop = (event) => event.stopPropagation();
function ActiveItemRow({ label, sublabel, active, activateLabel, activateDisabled, activatable = true, onActivate, onDeactivate, deactivateLabel, onRename, onRemove, badges, actions, editing, children }) {
  const clickable = (!active || Boolean(onDeactivate)) && !editing && activatable;
  const buttonLabel = active ? deactivateLabel ?? activateLabel : activateLabel;
  return /* @__PURE__ */ jsxs6(
    motion5.li,
    {
      layout: "position",
      initial: { opacity: 0, y: -4 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, height: 0 },
      transition: { duration: 0.18 },
      "aria-busy": clickable && activateDisabled ? true : void 0,
      "data-active": active ? "true" : void 0,
      className: cn(
        "group relative rounded-lg border bg-card px-3.5 py-3 transition-colors",
        active ? "border-primary/60 bg-primary/5" : clickable && "hover:border-primary/40 hover:bg-accent/40 focus-within:border-primary/40",
        active && clickable && "hover:bg-primary/10",
        clickable && activateDisabled && "opacity-70"
      ),
      children: [
        active ? /* @__PURE__ */ jsx6("span", { className: "absolute inset-y-2.5 left-0 w-0.5 rounded-full bg-primary", "aria-hidden": true }) : null,
        clickable ? /* @__PURE__ */ jsx6(
          "button",
          {
            type: "button",
            "aria-label": buttonLabel,
            title: buttonLabel,
            "aria-pressed": onDeactivate ? active : void 0,
            disabled: activateDisabled,
            onClick: active ? onDeactivate : onActivate,
            className: "absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-progress"
          }
        ) : null,
        editing ?? /* @__PURE__ */ jsxs6("div", { className: "pointer-events-none relative flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs6("span", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxs6("span", { "data-slot": "item-title", className: "flex h-5 min-w-0 items-center gap-1.5", children: [
              /* @__PURE__ */ jsx6("span", { className: "truncate text-sm font-medium", children: label }),
              active ? /* @__PURE__ */ jsx6(motion5.span, { className: "flex shrink-0", initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.18 }, children: /* @__PURE__ */ jsxs6(Badge, { className: "h-4 gap-0.5 px-1.5 py-0 text-[10px] leading-none", children: [
                /* @__PURE__ */ jsx6(Check, { className: "h-2.5 w-2.5", "aria-hidden": true }),
                "Em uso"
              ] }) }, "active") : null,
              badges
            ] }),
            sublabel ? /* @__PURE__ */ jsx6("span", { className: "block text-[11px] text-muted-foreground", children: sublabel }) : null
          ] }),
          /* @__PURE__ */ jsxs6(
            "div",
            {
              "data-slot": "item-actions",
              onClick: stop,
              className: "pointer-events-auto relative z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100",
              children: [
                actions,
                onRename ? /* @__PURE__ */ jsx6(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Renomear ${label}`, title: "Renomear", onClick: onRename, children: /* @__PURE__ */ jsx6(Pencil, { className: "h-4 w-4", "aria-hidden": true }) }) : null,
                onRemove ? /* @__PURE__ */ jsx6(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8 text-destructive hover:text-destructive", "aria-label": `Remover ${label}`, title: "Remover", onClick: onRemove, children: /* @__PURE__ */ jsx6(Trash22, { className: "h-4 w-4", "aria-hidden": true }) }) : null
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx6("div", { className: "pointer-events-none relative", children })
      ]
    }
  );
}

// src/react/feedback/EmptyState.tsx
import { motion as motion6 } from "framer-motion";
import { Inbox } from "lucide-react";
import { jsx as jsx7, jsxs as jsxs7 } from "react/jsx-runtime";
function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction, children }) {
  return /* @__PURE__ */ jsxs7(
    motion6.div,
    {
      variants: fadeUp,
      initial: "hidden",
      animate: "visible",
      className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center",
      children: [
        /* @__PURE__ */ jsx7("div", { className: "rounded-full bg-muted p-3", children: /* @__PURE__ */ jsx7(Icon, { className: "h-6 w-6 text-muted-foreground", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs7("div", { className: "max-w-sm space-y-1", children: [
          /* @__PURE__ */ jsx7("p", { className: "text-sm font-semibold text-foreground", children: title }),
          description && /* @__PURE__ */ jsx7("p", { className: "text-xs text-muted-foreground", children: description })
        ] }),
        actionLabel && onAction && /* @__PURE__ */ jsx7(Button, { size: "sm", variant: "outline", onClick: onAction, children: actionLabel }),
        children
      ]
    }
  );
}

// src/integrations/ia/features/ai/hooks/useAiApiKeys.ts
import { useEffect as useEffect3 } from "react";
import { useMutation as useMutation2, useQuery as useQuery3, useQueryClient as useQueryClient3 } from "@tanstack/react-query";
import { toast as toast3 } from "sonner";
var aiApiKeysKey = (provider) => [AI_QUERY_KEY, "api-keys", provider];
var base = (provider) => `/ai/providers/${provider}/keys`;
function invalidateDependents(queryClient) {
  void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
function useAiApiKeys(provider) {
  return useQuery3({
    queryKey: [AI_QUERY_KEY, "api-keys", provider],
    enabled: provider !== null,
    queryFn: async () => unwrapApi((await integrationsApi().get(base(provider))).data)
  });
}
function useKeysMutation(provider, request, messages) {
  const queryClient = useQueryClient3();
  return useMutation2({
    mutationFn: request,
    onSuccess: (keys) => {
      queryClient.setQueryData(aiApiKeysKey(provider), keys);
      invalidateDependents(queryClient);
      toast3.success(messages.success);
    },
    onError: (error) => toast3.error(apiErrorMessage(error, messages.error))
  });
}
function useCreateAiApiKey(provider) {
  return useKeysMutation(
    provider,
    async (input) => unwrapApi((await integrationsApi().post(base(provider), input)).data),
    { success: "Chave de API adicionada", error: "N\xE3o foi poss\xEDvel adicionar a chave" }
  );
}
function useUpdateAiApiKey(provider, success = "Chave de API atualizada") {
  return useKeysMutation(
    provider,
    async ({ id, input }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}`, input)).data),
    { success, error: "N\xE3o foi poss\xEDvel salvar a chave" }
  );
}
function useUpdateAiKeyBilling(provider) {
  return useKeysMutation(
    provider,
    async ({ id, billing }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/billing`, billing)).data),
    { success: "Plano de cobran\xE7a salvo", error: "N\xE3o foi poss\xEDvel salvar o plano de cobran\xE7a" }
  );
}
function useRemoveAiApiKey(provider) {
  return useKeysMutation(
    provider,
    async (id) => unwrapApi((await integrationsApi().delete(`${base(provider)}/${id}`)).data),
    { success: "Chave de API removida", error: "N\xE3o foi poss\xEDvel remover a chave" }
  );
}
function useOptimisticKeysMutation(provider, request, optimistic, messages) {
  const queryClient = useQueryClient3();
  const key2 = aiApiKeysKey(provider);
  return useMutation2({
    mutationFn: request,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: key2 });
      const previous = queryClient.getQueryData(key2);
      queryClient.setQueryData(key2, (rows) => rows ? optimistic(rows, vars) : rows);
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key2, context.previous);
      toast3.error(apiErrorMessage(error, messages.error));
    },
    onSuccess: (keys, vars) => {
      queryClient.setQueryData(key2, keys);
      invalidateDependents(queryClient);
      toast3.success(messages.success(vars));
    }
  });
}
function useToggleAiApiKey(provider) {
  return useOptimisticKeysMutation(
    provider,
    async ({ id, selected }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/selection`, { selected })).data),
    (rows, { id, selected }) => {
      const noPrimary = !rows.some((row) => row.primary);
      return rows.map((row) => row.id === id ? { ...row, active: selected, primary: row.primary || selected && noPrimary } : row);
    },
    { success: ({ selected }) => selected ? "Chave posta em uso" : "Chave tirada de uso", error: "N\xE3o foi poss\xEDvel alterar a chave em uso" }
  );
}
function useMakePrimaryAiApiKey(provider) {
  return useOptimisticKeysMutation(
    provider,
    async (id) => unwrapApi((await integrationsApi().post(`${base(provider)}/${id}/primary`)).data),
    (rows, id) => rows.map((row) => ({ ...row, primary: row.id === id, active: row.active || row.id === id })),
    { success: () => "Chave principal atualizada", error: "N\xE3o foi poss\xEDvel tornar a chave principal" }
  );
}
function useAiApiKeysRealtime(provider) {
  const queryClient = useQueryClient3();
  useEffect3(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const handler = (payload) => {
      if (payload?.provider && payload.provider !== provider) return;
      void queryClient.invalidateQueries({ queryKey: aiApiKeysKey(provider) });
      invalidateDependents(queryClient);
    };
    channel.bind(AI_PROVIDER_KEYS_UPDATED_EVENT, handler);
    channel.bind("pusher:subscription_succeeded", handler);
    return () => {
      channel.unbind(AI_PROVIDER_KEYS_UPDATED_EVENT, handler);
      channel.unbind("pusher:subscription_succeeded", handler);
      releaseChannel(name3);
    };
  }, [queryClient, provider]);
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingDialog.tsx
import { useEffect as useEffect4 } from "react";
import { useForm as useForm2, useWatch } from "react-hook-form";
import { zodResolver as zodResolver2 } from "@hookform/resolvers/zod";
import { AnimatePresence as AnimatePresence2, motion as motion7 } from "framer-motion";
import { Loader2 as Loader22 } from "lucide-react";

// src/integrations/ia/features/ai-billing/schemas.ts
import { z as z4 } from "zod";
var AI_BILLING_MODES = ["usage", "subscription", "credits"];
var AI_BILLING_MODE_LABELS = {
  usage: "Pago por uso",
  subscription: "Assinatura",
  credits: "Cr\xE9ditos"
};
var AI_BILLING_CURRENCIES = ["USD", "BRL"];
var money = (label) => z4.number({ error: `Informe ${label}` }).finite(`Informe ${label}`).min(0, `${label[0].toUpperCase()}${label.slice(1)} n\xE3o pode ser negativo`).max(1e6, "Valor alto demais");
var dateKey = z4.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data v\xE1lida");
var optionalDate2 = dateKey.nullable();
var usageBillingSchema = z4.object({ mode: z4.literal("usage") });
var subscriptionBillingSchema = z4.object({
  mode: z4.literal("subscription"),
  amount: money("o valor da mensalidade").refine((value) => value > 0, "A mensalidade precisa ser maior que zero"),
  currency: z4.enum(AI_BILLING_CURRENCIES, { error: "Escolha a moeda" }),
  renewalDay: z4.number({ error: "Informe o dia de renova\xE7\xE3o" }).int("Use um dia inteiro").min(1, "Use um dia de 1 a 31").max(31, "Use um dia de 1 a 31"),
  iofPercent: z4.number().finite().min(0, "O IOF/spread n\xE3o pode ser negativo").max(100, "Use no m\xE1ximo 100%").nullable()
});
var creditsBillingSchema = z4.object({
  mode: z4.literal("credits"),
  faceValueUsd: money("o valor de face").refine((value) => value > 0, "O valor de face precisa ser maior que zero"),
  paidAmount: money("o valor pago"),
  paidCurrency: z4.enum(AI_BILLING_CURRENCIES, { error: "Escolha a moeda" }),
  startsAt: optionalDate2,
  expiresAt: optionalDate2,
  exhaustedAt: optionalDate2
}).refine((value) => !value.startsAt || !value.expiresAt || value.expiresAt >= value.startsAt, { message: "A validade precisa ser depois do in\xEDcio", path: ["expiresAt"] });
var aiKeyBillingSchema = z4.discriminatedUnion("mode", [usageBillingSchema, subscriptionBillingSchema, creditsBillingSchema]);
var formatAmount = (amount, currency) => new Intl.NumberFormat("pt-BR", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
var formatDay = (key2) => `${key2.slice(8, 10)}/${key2.slice(5, 7)}/${key2.slice(0, 4)}`;
function billingSummary(billing) {
  switch (billing.mode) {
    case "usage":
      return "Pago por uso";
    case "subscription":
      return `Assinatura de ${formatAmount(billing.amount, billing.currency)}/m\xEAs \xB7 renova dia ${billing.renewalDay}${billing.iofPercent ? ` \xB7 IOF/spread ${billing.iofPercent.toLocaleString("pt-BR")}%` : ""}`;
    case "credits":
      return `Cr\xE9ditos de ${formatAmount(billing.faceValueUsd, "USD")} \xB7 ${billing.paidAmount === 0 ? "concedidos" : `pagos ${formatAmount(billing.paidAmount, billing.paidCurrency)}`}${billing.expiresAt ? ` \xB7 v\xE1lidos at\xE9 ${formatDay(billing.expiresAt)}` : ""}`;
  }
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingFields.tsx
import { Controller as Controller2 } from "react-hook-form";

// src/react/ui/date-picker.tsx
import * as React from "react";
import { format, isValid as isValid2, parse } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

// src/react/ui/calendar.tsx
import { ChevronLeft, ChevronRight as ChevronRight2 } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "date-fns/locale";
import "react-day-picker/style.css";
import { jsx as jsx8 } from "react/jsx-runtime";
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  fixedWeeks = true,
  ...props
}) {
  return /* @__PURE__ */ jsx8(
    DayPicker,
    {
      locale: ptBR,
      showOutsideDays,
      fixedWeeks,
      className: cn("p-3", className),
      classNames: {
        months: "relative flex flex-col sm:flex-row gap-2",
        month: "flex flex-col gap-3",
        month_caption: "flex h-9 items-center justify-center",
        caption_label: "text-sm font-medium capitalize",
        nav: "pointer-events-none absolute top-0 left-0 right-0 z-30 flex h-9 items-center justify-between px-1",
        button_previous: "pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground",
        button_next: "pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "text-muted-foreground rounded-md w-8 font-normal text-[0.7rem] uppercase",
        week: "flex w-full mt-1",
        day: "relative h-8 w-8 text-center text-sm p-0 focus-within:relative focus-within:z-20",
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 font-normal aria-selected:opacity-100"
        ),
        range_start: "day-range-start",
        range_end: "day-range-end",
        selected: (
          // Cor primária do tema (`primary`), nunca fixa.
          "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary/90 [&>button]:hover:text-primary-foreground [&>button]:focus:bg-primary/90 [&>button]:focus:text-primary-foreground"
        ),
        today: "[&>button]:bg-accent [&>button]:text-accent-foreground",
        outside: "day-outside text-muted-foreground aria-selected:bg-accent/50 aria-selected:text-muted-foreground",
        disabled: "text-muted-foreground opacity-40 line-through",
        range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
        hidden: "invisible",
        ...classNames
      },
      components: {
        Chevron: ({ orientation }) => orientation === "left" ? /* @__PURE__ */ jsx8(ChevronLeft, { className: "h-4 w-4" }) : /* @__PURE__ */ jsx8(ChevronRight2, { className: "h-4 w-4" })
      },
      ...props
    }
  );
}
Calendar.displayName = "Calendar";

// src/react/ui/date-picker.tsx
import { jsx as jsx9, jsxs as jsxs8 } from "react/jsx-runtime";
function parseValue(value) {
  if (!value) return void 0;
  const parsed = parse(value, "yyyy-MM-dd", /* @__PURE__ */ new Date());
  return isValid2(parsed) ? parsed : void 0;
}
function DatePicker({
  value,
  onChange,
  disabled,
  fromDate,
  toDate,
  placeholder = "Selecionar data",
  id,
  className,
  inputDisabled
}) {
  const [open, setOpen] = React.useState(false);
  const selected = parseValue(value);
  const display2 = selected ? format(selected, "dd/MM/yyyy") : placeholder;
  return /* @__PURE__ */ jsxs8(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx9(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs8(
      Button,
      {
        id,
        type: "button",
        variant: "outline",
        disabled: inputDisabled,
        className: cn(
          "w-full justify-start text-left font-normal h-10 truncate px-3",
          !selected && "text-muted-foreground",
          className
        ),
        children: [
          /* @__PURE__ */ jsx9(CalendarIcon, { className: "mr-2 h-4 w-4 shrink-0" }),
          /* @__PURE__ */ jsx9("span", { className: "truncate", children: display2 })
        ]
      }
    ) }),
    /* @__PURE__ */ jsx9(PopoverContent, { className: "w-auto p-0", align: "start", children: /* @__PURE__ */ jsx9(
      Calendar,
      {
        mode: "single",
        selected,
        defaultMonth: selected ?? fromDate,
        startMonth: fromDate,
        endMonth: toDate,
        disabled,
        onSelect: (date) => {
          if (!date) return;
          onChange(format(date, "yyyy-MM-dd"));
          setOpen(false);
        }
      }
    ) })
  ] });
}

// src/react/ui/money-input.tsx
import * as React2 from "react";

// src/react/lib/format.ts
function formatNumberBR(value, decimals = 2) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}
function parseBankingInputBR(value, decimals = 2) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return 0;
  const divisor = Math.pow(10, Math.max(0, decimals));
  return parseInt(digits, 10) / divisor;
}

// src/react/ui/money-input.tsx
import { jsx as jsx10, jsxs as jsxs9 } from "react/jsx-runtime";
var MoneyInput = React2.forwardRef(({ value, onChange, prefix = "R$", decimals = 2, className, ...props }, ref) => /* @__PURE__ */ jsxs9("div", { className: "relative", children: [
  /* @__PURE__ */ jsx10("span", { className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground", children: prefix }),
  /* @__PURE__ */ jsx10(
    Input,
    {
      ref,
      type: "text",
      inputMode: "decimal",
      value: formatNumberBR(value || 0, decimals),
      onChange: (event) => onChange(parseBankingInputBR(event.target.value, decimals)),
      className: cn("pl-10 font-mono", className),
      ...props
    }
  )
] }));
MoneyInput.displayName = "MoneyInput";

// src/react/ui/number-field.tsx
import { Controller } from "react-hook-form";
import { jsx as jsx11 } from "react/jsx-runtime";
function FormNumberInput({ control, name: name3, id, nullable, step = 1, min, max, placeholder }) {
  return /* @__PURE__ */ jsx11(
    Controller,
    {
      control,
      name: name3,
      render: ({ field }) => {
        const value = field.value;
        return /* @__PURE__ */ jsx11(
          Input,
          {
            id,
            type: "number",
            step,
            min,
            max,
            placeholder,
            value: value === null || value === void 0 || Number.isNaN(value) ? "" : value,
            onChange: (event) => {
              const raw = event.target.value.trim();
              field.onChange(raw === "" ? nullable ? null : Number.NaN : Number(raw));
            }
          }
        );
      }
    }
  );
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingFields.tsx
import { jsx as jsx12, jsxs as jsxs10 } from "react/jsx-runtime";
var errorOf = (errors, name3) => errors[name3]?.message ?? void 0;
var CURRENCY_OPTIONS = AI_BILLING_CURRENCIES.map((value) => ({ value, label: value === "USD" ? "US$ (d\xF3lar)" : "R$ (real)" }));
var Hint = ({ children }) => /* @__PURE__ */ jsx12("p", { className: "text-xs text-muted-foreground", children });
var prefixOf = (currency) => currency === "USD" ? "US$" : "R$";
function CurrencyTabs({ control, name: name3, id }) {
  return /* @__PURE__ */ jsx12(Controller2, { control, name: name3, render: ({ field }) => /* @__PURE__ */ jsx12(OptionTabs, { id, options: CURRENCY_OPTIONS, value: field.value ?? "USD", onChange: field.onChange, size: "sm" }) });
}
function DateField({ control, name: name3, id, label, error, hint }) {
  return /* @__PURE__ */ jsxs10(Field, { id, label, error, children: [
    /* @__PURE__ */ jsx12(Controller2, { control, name: name3, render: ({ field }) => /* @__PURE__ */ jsx12(DatePicker, { id, value: field.value ?? "", onChange: (value) => field.onChange(value || null), placeholder: "Sem data" }) }),
    hint ? /* @__PURE__ */ jsx12(Hint, { children: hint }) : null
  ] });
}
function SubscriptionFields({ control, errors, currency }) {
  return /* @__PURE__ */ jsxs10("div", { className: FORM_GRID, children: [
    /* @__PURE__ */ jsx12(Field, { id: "billing-currency", label: "Moeda *", children: /* @__PURE__ */ jsx12(CurrencyTabs, { control, name: "currency", id: "billing-currency" }) }),
    /* @__PURE__ */ jsx12(Field, { id: "billing-amount", label: "Mensalidade *", error: errorOf(errors, "amount"), children: /* @__PURE__ */ jsx12(Controller2, { control, name: "amount", render: ({ field }) => /* @__PURE__ */ jsx12(MoneyInput, { id: "billing-amount", prefix: prefixOf(currency), value: field.value, onChange: field.onChange }) }) }),
    /* @__PURE__ */ jsxs10(Field, { id: "billing-renewal", label: "Dia de renova\xE7\xE3o *", error: errorOf(errors, "renewalDay"), children: [
      /* @__PURE__ */ jsx12(FormNumberInput, { control, name: "renewalDay", id: "billing-renewal", min: 1, max: 31 }),
      /* @__PURE__ */ jsx12(Hint, { children: "Dia do m\xEAs em que a assinatura renova (31 vira o \xFAltimo dia nos meses mais curtos)" })
    ] }),
    /* @__PURE__ */ jsxs10(Field, { id: "billing-iof", label: "IOF/spread (%)", error: errorOf(errors, "iofPercent"), children: [
      /* @__PURE__ */ jsx12(FormNumberInput, { control, name: "iofPercent", id: "billing-iof", nullable: true, step: 0.01, min: 0, max: 100, placeholder: "Sem IOF" }),
      /* @__PURE__ */ jsx12(Hint, { children: "Opcional: somado \xE0 mensalidade (ex.: cart\xE3o em reais numa assinatura em d\xF3lar)" })
    ] })
  ] });
}
function CreditsFields({ control, errors, paidCurrency }) {
  return /* @__PURE__ */ jsxs10("div", { className: FORM_GRID, children: [
    /* @__PURE__ */ jsx12(Field, { id: "billing-face", label: "Valor de face (US$) *", error: errorOf(errors, "faceValueUsd"), children: /* @__PURE__ */ jsx12(Controller2, { control, name: "faceValueUsd", render: ({ field }) => /* @__PURE__ */ jsx12(MoneyInput, { id: "billing-face", prefix: "US$", value: field.value, onChange: field.onChange }) }) }),
    /* @__PURE__ */ jsx12(Field, { id: "billing-paid-currency", label: "Moeda do pagamento *", children: /* @__PURE__ */ jsx12(CurrencyTabs, { control, name: "paidCurrency", id: "billing-paid-currency" }) }),
    /* @__PURE__ */ jsxs10(Field, { id: "billing-paid", label: "Valor pago *", error: errorOf(errors, "paidAmount"), children: [
      /* @__PURE__ */ jsx12(Controller2, { control, name: "paidAmount", render: ({ field }) => /* @__PURE__ */ jsx12(MoneyInput, { id: "billing-paid", prefix: prefixOf(paidCurrency), value: field.value, onChange: field.onChange }) }),
      /* @__PURE__ */ jsx12(Hint, { children: "0 quando os cr\xE9ditos foram concedidos" })
    ] }),
    /* @__PURE__ */ jsx12(DateField, { control, name: "startsAt", id: "billing-starts", label: "In\xEDcio", hint: "Vazio = a data em que o plano foi salvo", error: errorOf(errors, "startsAt") }),
    /* @__PURE__ */ jsx12(DateField, { control, name: "expiresAt", id: "billing-expires", label: "Validade", hint: "Depois dela, as chamadas usam o custo de tabela", error: errorOf(errors, "expiresAt") }),
    /* @__PURE__ */ jsx12(DateField, { control, name: "exhaustedAt", id: "billing-exhausted", label: "Esgotado em", hint: `Opcional: registre quando o uso fora do ${aiAppName()} esgotou os cr\xE9ditos`, error: errorOf(errors, "exhaustedAt") })
  ] });
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingDialog.tsx
import { jsx as jsx13, jsxs as jsxs11 } from "react/jsx-runtime";
var MODE_OPTIONS = AI_BILLING_MODES.map((value) => ({ value, label: AI_BILLING_MODE_LABELS[value] }));
var MODE_HELP = {
  usage: "O custo efetivo \xE9 o custo de tabela de cada chamada.",
  subscription: "A mensalidade \xE9 rateada por dia e dividida pelo uso total da assinatura no dia (o uso fora do app tamb\xE9m consome o plano). Chaves da mesma conta contam a mensalidade uma vez.",
  credits: "O custo efetivo \xE9 o custo de tabela \xD7 (valor pago \xF7 valor de face). Fora da validade ou com os cr\xE9ditos esgotados, vale o custo de tabela."
};
function billingDefaults(mode, current) {
  if (current?.mode === mode) return current;
  if (mode === "subscription") return { mode, amount: 10, currency: "USD", renewalDay: (/* @__PURE__ */ new Date()).getDate(), iofPercent: null };
  if (mode === "credits") return { mode, faceValueUsd: 100, paidAmount: 0, paidCurrency: "USD", startsAt: null, expiresAt: null, exhaustedAt: null };
  return { mode: "usage" };
}
function ApiKeyBillingDialog({ provider, target, open, onOpenChange }) {
  const save = useUpdateAiKeyBilling(provider);
  const form = useForm2({ resolver: zodResolver2(aiKeyBillingSchema), mode: "onChange", defaultValues: target?.billing ?? { mode: "usage" } });
  const values = useWatch({ control: form.control });
  const errors = form.formState.errors;
  useEffect4(() => {
    if (open) form.reset(target?.billing ?? { mode: "usage" });
  }, [open, target, form]);
  const changeMode = (mode) => form.reset(billingDefaults(mode, target?.billing ?? null), { keepDefaultValues: true });
  const submit = form.handleSubmit(async (billing) => {
    if (!target) return;
    const done = await save.mutateAsync({ id: target.id, billing }).then(() => true, () => false);
    if (done) onOpenChange(false);
  });
  return /* @__PURE__ */ jsx13(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs11(DialogContent, { className: "sm:max-w-xl", children: [
    /* @__PURE__ */ jsxs11(DialogHeader, { children: [
      /* @__PURE__ */ jsxs11(DialogTitle, { children: [
        "Plano de cobran\xE7a",
        target ? ` \u2014 ${target.name}` : ""
      ] }),
      /* @__PURE__ */ jsx13(DialogDescription, { children: "Define o custo efetivo das chamadas que esta chave atender." })
    ] }),
    /* @__PURE__ */ jsxs11("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsx13(OptionTabs, { id: "billing-mode", options: MODE_OPTIONS, value: values.mode, onChange: changeMode, className: "w-full" }),
      /* @__PURE__ */ jsx13(AnimatePresence2, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs11(motion7.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.18 }, className: "space-y-4", children: [
        /* @__PURE__ */ jsx13("p", { className: "text-sm text-muted-foreground", children: MODE_HELP[values.mode] }),
        values.mode === "subscription" ? /* @__PURE__ */ jsx13(SubscriptionFields, { control: form.control, errors, currency: values.currency ?? "USD" }) : null,
        values.mode === "credits" ? /* @__PURE__ */ jsx13(CreditsFields, { control: form.control, errors, paidCurrency: values.paidCurrency ?? "USD" }) : null
      ] }, values.mode) })
    ] }),
    /* @__PURE__ */ jsxs11(DialogFooter, { children: [
      /* @__PURE__ */ jsx13(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: save.isPending, children: "Cancelar" }),
      /* @__PURE__ */ jsxs11(Button, { type: "button", className: "gap-1.5", disabled: save.isPending || !target, onClick: () => void submit(), children: [
        save.isPending && /* @__PURE__ */ jsx13(Loader22, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
        "Salvar plano"
      ] })
    ] })
  ] }) });
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyFormDialog.tsx
import { useForm as useForm3 } from "react-hook-form";
import { zodResolver as zodResolver3 } from "@hookform/resolvers/zod";
import { z as z5 } from "zod";
import { Loader2 as Loader23 } from "lucide-react";
import { jsx as jsx14, jsxs as jsxs12 } from "react/jsx-runtime";
var REPLACE_FORM_SCHEMA = replaceAiApiKeySecretSchema.extend({ name: z5.string() });
function ApiKeyFormDialog({ provider, providerName, target, open, onOpenChange }) {
  const replacing = target !== null;
  const create = useCreateAiApiKey(provider);
  const update = useUpdateAiApiKey(provider, "Segredo da chave substitu\xEDdo");
  const pending = create.isPending || update.isPending;
  const form = useForm3({
    resolver: zodResolver3(replacing ? REPLACE_FORM_SCHEMA : createAiApiKeySchema),
    mode: "onChange",
    defaultValues: { name: "", secret: "" }
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit(async (values) => {
    const done = replacing ? await update.mutateAsync({ id: target.id, input: { secret: values.secret } }).then(() => true, () => false) : await create.mutateAsync(values).then(() => true, () => false);
    if (done) {
      form.reset();
      onOpenChange(false);
    }
  });
  const onKeyDown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    void submit();
  };
  return /* @__PURE__ */ jsx14(
    Dialog,
    {
      open,
      onOpenChange: (next) => {
        if (!next) form.reset();
        onOpenChange(next);
      },
      children: /* @__PURE__ */ jsxs12(DialogContent, { className: "sm:max-w-lg", children: [
        /* @__PURE__ */ jsxs12(DialogHeader, { children: [
          /* @__PURE__ */ jsx14(DialogTitle, { children: replacing ? `Substituir o segredo de "${target.name}"` : `Nova chave de API \u2014 ${providerName}` }),
          /* @__PURE__ */ jsx14(DialogDescription, { children: replacing ? `O nome e o hist\xF3rico de consumo continuam nesta chave.${target.active ? " Ela est\xE1 em uso: o provedor passa a usar o novo segredo na hora." : ""}` : "O segredo \xE9 cifrado no servidor e nunca \xE9 exibido de novo. A primeira chave do provedor j\xE1 entra em uso." })
        ] }),
        /* @__PURE__ */ jsxs12("div", { className: "space-y-4", onKeyDown, children: [
          !replacing && /* @__PURE__ */ jsx14(Field, { id: "ai-api-key-name", label: "Nome *", error: errors.name?.message, children: /* @__PURE__ */ jsx14(Input, { id: "ai-api-key-name", placeholder: "Ex.: Conta pessoal", autoFocus: true, ...form.register("name") }) }),
          /* @__PURE__ */ jsx14(Field, { id: "ai-api-key-secret", label: replacing ? "Novo segredo *" : "Chave de API *", error: errors.secret?.message, children: /* @__PURE__ */ jsx14(Input, { id: "ai-api-key-secret", type: "password", autoComplete: "off", spellCheck: false, autoFocus: replacing, ...form.register("secret") }) })
        ] }),
        /* @__PURE__ */ jsxs12(DialogFooter, { children: [
          /* @__PURE__ */ jsx14(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: pending, children: "Cancelar" }),
          /* @__PURE__ */ jsxs12(Button, { type: "button", className: "gap-1.5", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
            pending && /* @__PURE__ */ jsx14(Loader23, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
            replacing ? "Substituir" : "Adicionar"
          ] })
        ] })
      ] })
    }
  );
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyItem.tsx
import { useState as useState4 } from "react";
import { motion as motion8 } from "framer-motion";
import { Receipt, RefreshCcw, Star } from "lucide-react";
import { format as format2 } from "date-fns";
import { ptBR as ptBR2 } from "date-fns/locale";
import { toast as toast4 } from "sonner";

// src/react/list/InlineRenameField.tsx
import { useForm as useForm4 } from "react-hook-form";
import { zodResolver as zodResolver4 } from "@hookform/resolvers/zod";
import { z as z6 } from "zod";
import { Loader2 as Loader24 } from "lucide-react";
import { jsx as jsx15, jsxs as jsxs13 } from "react/jsx-runtime";
function InlineRenameField({ defaultValue, label, schema, pending, onSave, onCancel }) {
  const form = useForm4({ resolver: zodResolver4(z6.object({ value: schema })), mode: "onChange", defaultValues: { value: defaultValue } });
  const error = form.formState.errors.value?.message;
  const submit = form.handleSubmit(async ({ value }) => {
    if (await onSave(value)) onCancel();
  });
  return /* @__PURE__ */ jsxs13("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs13("div", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsx15(
        Input,
        {
          autoFocus: true,
          "aria-label": label,
          ...form.register("value"),
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              onCancel();
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.stopPropagation();
            void submit();
          }
        }
      ),
      /* @__PURE__ */ jsxs13(Button, { type: "button", size: "sm", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
        pending && /* @__PURE__ */ jsx15(Loader24, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
        "Salvar"
      ] }),
      /* @__PURE__ */ jsx15(Button, { type: "button", size: "sm", variant: "ghost", onClick: onCancel, children: "Cancelar" })
    ] }),
    error && /* @__PURE__ */ jsx15("p", { role: "alert", className: "text-xs text-destructive", children: error })
  ] });
}

// src/integrations/ia/features/ai/components/api-keys/RemoveApiKeyDialog.tsx
import { Loader2 as Loader25 } from "lucide-react";
import { jsx as jsx16, jsxs as jsxs14 } from "react/jsx-runtime";
function removeApiKeyMessage(apiKey, providerName) {
  const history = 'O consumo j\xE1 medido com esta chave continua no filtro "Chaves removidas".';
  if (apiKey.primary) return `Esta \xE9 a \xFAnica chave e est\xE1 em uso: o ${providerName} fica "N\xE3o configurado" e as features que dependem dele ficam indispon\xEDveis at\xE9 voc\xEA adicionar outra chave.`;
  if (apiKey.active) return `A chave sai do rod\xEDzio e o segredo \xE9 apagado do ${aiAppName()}; as outras chaves em uso continuam atendendo o ${providerName}. ${history}`;
  return `O segredo \xE9 apagado do ${aiAppName()}. ${history}`;
}
function RemoveApiKeyDialog({ provider, providerName, apiKey, open, onOpenChange }) {
  const remove = useRemoveAiApiKey(provider);
  return /* @__PURE__ */ jsx16(AlertDialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs14(AlertDialogContent, { children: [
    /* @__PURE__ */ jsxs14(AlertDialogHeader, { children: [
      /* @__PURE__ */ jsxs14(AlertDialogTitle, { children: [
        'Remover a chave "',
        apiKey.name,
        '"?'
      ] }),
      /* @__PURE__ */ jsx16(AlertDialogDescription, { children: removeApiKeyMessage(apiKey, providerName) })
    ] }),
    /* @__PURE__ */ jsxs14(AlertDialogFooter, { children: [
      /* @__PURE__ */ jsx16(AlertDialogCancel, { children: "Cancelar" }),
      /* @__PURE__ */ jsxs14(
        AlertDialogAction,
        {
          className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          disabled: remove.isPending,
          onClick: (event) => {
            event.preventDefault();
            remove.mutate(apiKey.id, { onSuccess: () => onOpenChange(false) });
          },
          children: [
            remove.isPending && /* @__PURE__ */ jsx16(Loader25, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
            "Remover"
          ]
        }
      )
    ] })
  ] }) });
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeyItem.tsx
import { Fragment as Fragment2, jsx as jsx17, jsxs as jsxs15 } from "react/jsx-runtime";
var PRIMARY_KEY_RULE_MESSAGE = "Esta \xE9 a chave principal: torne outra chave principal antes";
function ApiKeyItem({ provider, providerName, apiKey, hasOthers, onReplaceSecret, onEditBilling }) {
  const toggle = useToggleAiApiKey(provider);
  const makePrimary = useMakePrimaryAiApiKey(provider);
  const rename = useUpdateAiApiKey(provider, "Chave renomeada");
  const [renaming, setRenaming] = useState4(false);
  const [removing, setRemoving] = useState4(false);
  const pending = toggle.isPending || makePrimary.isPending;
  const requestRemove = () => {
    if (apiKey.primary && hasOthers) {
      toast4.error(`${PRIMARY_KEY_RULE_MESSAGE} de remov\xEA-la`);
      return;
    }
    setRemoving(true);
  };
  const deactivate = () => {
    if (apiKey.primary) {
      toast4.error(`${PRIMARY_KEY_RULE_MESSAGE} de tir\xE1-la de uso`);
      return;
    }
    toggle.mutate({ id: apiKey.id, selected: false });
  };
  return /* @__PURE__ */ jsx17(
    ActiveItemRow,
    {
      label: apiKey.name,
      sublabel: /* @__PURE__ */ jsxs15("span", { className: "flex flex-col gap-0.5", children: [
        /* @__PURE__ */ jsx17("span", { children: `Segredo definido \xB7 criada em ${format2(new Date(apiKey.createdAt), "dd/MM/yyyy", { locale: ptBR2 })}` }),
        onEditBilling ? /* @__PURE__ */ jsx17("span", { "data-slot": "billing-summary", className: "text-foreground/80", children: billingSummary(apiKey.billing ?? { mode: "usage" }) }) : null,
        onEditBilling ? (apiKey.billingNotices ?? []).map((notice) => /* @__PURE__ */ jsx17("span", { "data-slot": "billing-notice", children: notice }, notice)) : null
      ] }),
      active: apiKey.active,
      activateLabel: `Usar a chave ${apiKey.name}`,
      deactivateLabel: `Tirar a chave ${apiKey.name} de uso`,
      activateDisabled: pending,
      onActivate: () => toggle.mutate({ id: apiKey.id, selected: true }),
      onDeactivate: deactivate,
      onRename: () => setRenaming(true),
      onRemove: requestRemove,
      badges: apiKey.primary ? /* @__PURE__ */ jsx17(motion8.span, { className: "flex shrink-0", initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.18 }, children: /* @__PURE__ */ jsxs15(Badge, { variant: "outline", className: "h-4 gap-0.5 border-primary/60 px-1.5 py-0 text-[10px] leading-none text-primary", children: [
        /* @__PURE__ */ jsx17(Star, { className: "h-2.5 w-2.5 fill-current", "aria-hidden": true }),
        "Principal"
      ] }) }, "primary") : null,
      actions: /* @__PURE__ */ jsxs15(Fragment2, { children: [
        !apiKey.primary ? /* @__PURE__ */ jsx17(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Tornar ${apiKey.name} a chave principal`, title: "Tornar principal", disabled: pending, onClick: () => makePrimary.mutate(apiKey.id), children: /* @__PURE__ */ jsx17(Star, { className: "h-4 w-4", "aria-hidden": true }) }) : null,
        onEditBilling ? /* @__PURE__ */ jsx17(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Plano de cobran\xE7a de ${apiKey.name}`, title: "Plano de cobran\xE7a", onClick: () => onEditBilling(apiKey), children: /* @__PURE__ */ jsx17(Receipt, { className: "h-4 w-4", "aria-hidden": true }) }) : null,
        /* @__PURE__ */ jsx17(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Substituir o segredo de ${apiKey.name}`, title: "Substituir segredo", onClick: () => onReplaceSecret(apiKey), children: /* @__PURE__ */ jsx17(RefreshCcw, { className: "h-4 w-4", "aria-hidden": true }) })
      ] }),
      editing: renaming ? /* @__PURE__ */ jsx17(
        InlineRenameField,
        {
          defaultValue: apiKey.name,
          label: "Nome da chave",
          schema: renameAiApiKeySchema.shape.name,
          pending: rename.isPending,
          onSave: (name3) => rename.mutateAsync({ id: apiKey.id, input: { name: name3 } }).then(() => true, () => false),
          onCancel: () => setRenaming(false)
        }
      ) : null,
      children: /* @__PURE__ */ jsx17(RemoveApiKeyDialog, { provider, providerName, apiKey, open: removing, onOpenChange: setRemoving })
    }
  );
}

// src/integrations/ia/features/ai/components/api-keys/ApiKeysCard.tsx
import { jsx as jsx18, jsxs as jsxs16 } from "react/jsx-runtime";
function ApiKeysCard({ provider, providerName }) {
  const keys = useAiApiKeys(provider);
  useAiApiKeysRealtime(provider);
  const [dialog, setDialog] = useState5({ open: false, target: null });
  const [billing, setBilling] = useState5({ open: false, target: null });
  const rows = keys.data ?? [];
  return /* @__PURE__ */ jsxs16(Card, { children: [
    /* @__PURE__ */ jsxs16(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs16("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs16(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx18(KeyRound, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Chaves de API"
        ] }),
        /* @__PURE__ */ jsxs16(CardDescription, { children: [
          "Cadastre v\xE1rias chaves com nome e clique para p\xF4r ou tirar cada uma de uso. Com mais de uma em uso, o ",
          aiAppName(),
          " reveza as chaves a cada gera\xE7\xE3o e, se uma falhar (recusada, sem saldo ou no limite), tenta a pr\xF3xima. O segredo nunca \xE9 exibido."
        ] }),
        aiKeyRingNote(provider) ? /* @__PURE__ */ jsxs16("p", { className: "flex items-start gap-1.5 text-xs text-muted-foreground", "data-slot": "key-ring-note", children: [
          /* @__PURE__ */ jsx18(Info, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary", "aria-hidden": true }),
          aiKeyRingNote(provider)
        ] }) : null
      ] }),
      /* @__PURE__ */ jsxs16(Button, { type: "button", size: "sm", className: "gap-1.5", onClick: () => setDialog({ open: true, target: null }), children: [
        /* @__PURE__ */ jsx18(Plus3, { className: "h-4 w-4", "aria-hidden": true }),
        "Adicionar chave"
      ] })
    ] }),
    /* @__PURE__ */ jsx18(CardContent, { children: keys.isLoading ? /* @__PURE__ */ jsxs16("div", { className: "space-y-2", role: "status", "aria-label": "Carregando chaves de API", children: [
      /* @__PURE__ */ jsx18(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS }),
      /* @__PURE__ */ jsx18(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS })
    ] }) : keys.isError ? /* @__PURE__ */ jsx18(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar as chaves", description: apiErrorMessage(keys.error, "Tente novamente."), onRetry: () => void keys.refetch() }) : rows.length === 0 ? /* @__PURE__ */ jsx18(EmptyState, { icon: KeyRound, title: "Nenhuma chave de API", description: `Sem chave em uso o ${providerName} fica "N\xE3o configurado".`, actionLabel: "Adicionar chave", onAction: () => setDialog({ open: true, target: null }) }) : /* @__PURE__ */ jsx18("ul", { className: "space-y-2", "aria-label": `Chaves de API do ${providerName}`, children: /* @__PURE__ */ jsx18(AnimatePresence3, { initial: false, children: rows.map((apiKey) => /* @__PURE__ */ jsx18(ApiKeyItem, { provider, providerName, apiKey, hasOthers: rows.length > 1, onReplaceSecret: (target) => setDialog({ open: true, target }), onEditBilling: hasKeyBilling(provider) ? (target) => setBilling({ open: true, target }) : void 0 }, apiKey.id)) }) }) }),
    /* @__PURE__ */ jsx18(
      ApiKeyFormDialog,
      {
        provider,
        providerName,
        target: dialog.target,
        open: dialog.open,
        onOpenChange: (open) => setDialog((current) => ({ ...current, open }))
      },
      dialog.target?.id ?? "new"
    ),
    hasKeyBilling(provider) ? /* @__PURE__ */ jsx18(ApiKeyBillingDialog, { provider, target: billing.target, open: billing.open, onOpenChange: (open) => setBilling((current) => ({ ...current, open })) }) : null
  ] });
}

// src/integrations/ia/features/ai/components/AiModelsCard.tsx
import { useMemo as useMemo2, useState as useState7 } from "react";
import Fuse from "fuse.js";
import { motion as motion9 } from "framer-motion";
import { Cpu, RefreshCw, Search } from "lucide-react";

// src/react/hooks/usePageVirtualizer.ts
import { useCallback, useEffect as useEffect5, useLayoutEffect, useRef, useState as useState6 } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
var APP_SCROLL_CONTAINER_ID = "main-content";
function getAppScrollContainer() {
  return typeof document === "undefined" ? null : document.getElementById(APP_SCROLL_CONTAINER_ID);
}
var useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect5 : useLayoutEffect;
function usePageVirtualizer({ count, estimateSize, overscan = 10, initialHeight = 800 }) {
  const anchorRef = useRef(null);
  const [scrollElement, setScrollElement] = useState6(null);
  const [scrollMargin, setScrollMargin] = useState6(0);
  const [stuck, setStuck] = useState6(false);
  const measure = useCallback(() => {
    const anchor = anchorRef.current;
    const container = getAppScrollContainer();
    if (!anchor || !container) return;
    const offset = anchor.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    setScrollMargin((current) => Math.abs(current - offset) < 1 ? current : offset);
    setStuck(container.scrollTop > offset);
  }, []);
  useIsomorphicLayoutEffect(() => {
    const container = getAppScrollContainer();
    setScrollElement(container);
    measure();
    if (!container) return;
    container.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    const page = container.firstElementChild;
    if (observer && page) observer.observe(page);
    return () => {
      container.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [measure]);
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateSize,
    overscan,
    scrollMargin,
    initialRect: { width: 0, height: initialHeight }
  });
  const items = virtualizer.getVirtualItems();
  const padTop = Math.max(0, (items[0]?.start ?? scrollMargin) - scrollMargin);
  const padBottom = Math.max(0, virtualizer.getTotalSize() - ((items.at(-1)?.end ?? scrollMargin) - scrollMargin));
  return { anchorRef, virtualizer, items, padTop, padBottom, stuck };
}

// src/integrations/ia/features/ai/components/AiModelsCard.tsx
import { Fragment as Fragment3, jsx as jsx19, jsxs as jsxs17 } from "react/jsx-runtime";
var ROW_HEIGHT = 52;
function AiModelsCard({ provider, dirty }) {
  const models = useAiModels(provider, !dirty);
  const refresh = useRefreshAiModels(provider);
  const [term, setTerm] = useState7("");
  const fuse = useMemo2(() => new Fuse(models.data ?? [], { keys: ["name", "id", "group"], threshold: 0.35, ignoreLocation: true }), [models.data]);
  const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : models.data ?? [];
  const { anchorRef, items, padTop, padBottom } = usePageVirtualizer({ count: visible.length, estimateSize: ROW_HEIGHT });
  return /* @__PURE__ */ jsxs17(Card, { children: [
    /* @__PURE__ */ jsxs17(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs17("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs17(CardTitle, { className: "text-base", children: [
          "Modelos dispon\xEDveis",
          models.data ? /* @__PURE__ */ jsx19("span", { className: "ml-2 font-mono text-xs text-muted-foreground", children: models.data.length }) : null
        ] }),
        /* @__PURE__ */ jsx19(CardDescription, { children: "Os modelos s\xE3o escolhidos em cada feature (aba da p\xE1gina Intelig\xEAncia Artificial)." })
      ] }),
      /* @__PURE__ */ jsxs17(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => void refresh(), disabled: dirty || models.isFetching, children: [
        /* @__PURE__ */ jsx19(motion9.span, { animate: { rotate: models.isFetching ? 360 : 0 }, transition: models.isFetching ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0.2 }, className: "inline-flex", children: /* @__PURE__ */ jsx19(RefreshCw, { className: "h-4 w-4", "aria-hidden": true }) }),
        "Atualizar"
      ] })
    ] }),
    /* @__PURE__ */ jsx19(CardContent, { className: "space-y-3", children: dirty ? /* @__PURE__ */ jsx19("p", { className: "text-sm text-muted-foreground", children: "Salve as altera\xE7\xF5es para listar os modelos com a nova configura\xE7\xE3o." }) : models.isLoading ? /* @__PURE__ */ jsx19(Skeleton, { className: "h-40 w-full" }) : models.isError ? /* @__PURE__ */ jsx19(ErrorState, { title: "N\xE3o foi poss\xEDvel listar os modelos", description: apiErrorMessage(models.error, "Confira a configura\xE7\xE3o e teste a conex\xE3o."), onRetry: () => void models.refetch() }) : (models.data ?? []).length === 0 ? /* @__PURE__ */ jsx19(EmptyState, { icon: Cpu, title: "Nenhum modelo dispon\xEDvel", description: "Conecte um provedor ou habilite modelos no servi\xE7o." }) : /* @__PURE__ */ jsxs17(Fragment3, { children: [
      /* @__PURE__ */ jsxs17("div", { className: "relative", children: [
        /* @__PURE__ */ jsx19(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }),
        /* @__PURE__ */ jsx19(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar modelo", "aria-label": "Buscar modelo", className: "pl-9" })
      ] }),
      /* @__PURE__ */ jsxs17("div", { ref: anchorRef, className: "rounded-md border", role: "list", "aria-label": "Modelos", children: [
        visible.length === 0 && /* @__PURE__ */ jsx19("p", { className: "p-4 text-center text-sm text-muted-foreground", children: "Nenhum modelo encontrado" }),
        /* @__PURE__ */ jsx19("div", { style: { paddingTop: padTop, paddingBottom: padBottom }, children: items.map((item) => {
          const model = visible[item.index];
          if (!model) return null;
          return /* @__PURE__ */ jsx19(ModelRow, { model }, model.id);
        }) })
      ] })
    ] }) })
  ] });
}
function ModelRow({ model }) {
  return /* @__PURE__ */ jsxs17("div", { role: "listitem", className: "flex items-center gap-3 border-b px-3 last:border-b-0", style: { height: ROW_HEIGHT }, children: [
    /* @__PURE__ */ jsxs17("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx19("span", { className: "block truncate text-sm font-medium", children: model.name }),
      /* @__PURE__ */ jsx19("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })
    ] }),
    model.variants.length > 0 && /* @__PURE__ */ jsx19("span", { className: "hidden shrink-0 text-[11px] text-muted-foreground sm:inline", children: model.variants.join(" \xB7 ") }),
    model.contextWindow && /* @__PURE__ */ jsxs17("span", { className: "shrink-0 font-mono text-[11px] text-muted-foreground", children: [
      Math.round(model.contextWindow / 1e3),
      "k"
    ] }),
    model.free && /* @__PURE__ */ jsx19("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\xE1tis" })
  ] });
}

// src/integrations/ia/features/ai/components/JevUsageCard.tsx
import { useMemo as useMemo6 } from "react";
import { AnimatePresence as AnimatePresence4, motion as motion11, useReducedMotion as useReducedMotion3 } from "framer-motion";
import { BarChart3 } from "lucide-react";

// src/react/ui/preset-date-range-filter.tsx
import { format as format4, subDays, subMonths } from "date-fns";
import { Calendar as Calendar2, CalendarDays, CalendarRange, Sparkles } from "lucide-react";

// src/react/ui/date-range-calendar.tsx
import * as React3 from "react";
import { format as format3, isBefore, isSameDay, isValid as isValid3, parse as parse2, startOfDay as startOfDay2 } from "date-fns";
import { Calendar as CalendarIcon2 } from "lucide-react";
import { jsx as jsx20, jsxs as jsxs18 } from "react/jsx-runtime";
var ISO = "yyyy-MM-dd";
function parseIsoDate(value) {
  if (!value) return void 0;
  const parsed = parse2(value, ISO, /* @__PURE__ */ new Date());
  return isValid3(parsed) ? parsed : void 0;
}
var toIsoDate = (value) => format3(value, ISO);
var display = (value) => {
  const date = parseIsoDate(value);
  return date ? format3(date, "dd/MM/yyyy") : value;
};
function formatRangeLabel(startDate, endDate, placeholder) {
  if (!startDate && !endDate) return placeholder;
  if (startDate && !endDate) return `Desde ${display(startDate)}`;
  if (!startDate && endDate) return `At\xE9 ${display(endDate)}`;
  return `${display(startDate)} - ${display(endDate)}`;
}
function DateRangeCalendarImpl({ value, onChange, placeholder = "Selecionar per\xEDodo", className }) {
  const [open, setOpen] = React3.useState(false);
  const [hoveredDate, setHoveredDate] = React3.useState(void 0);
  const selectedFrom = parseIsoDate(value.startDate);
  const selectedTo = parseIsoDate(value.endDate);
  const selected = selectedFrom || selectedTo ? { from: selectedFrom, to: selectedTo } : void 0;
  const previewRange = (() => {
    if (!selectedFrom || selectedTo || !hoveredDate) return null;
    const start = startOfDay2(selectedFrom);
    const hover = startOfDay2(hoveredDate);
    if (isSameDay(hover, start)) return null;
    return isBefore(hover, start) ? { from: hover, to: start } : { from: start, to: hover };
  })();
  const hasValue = Boolean(value.startDate || value.endDate);
  const isPreviewDate = (date) => {
    if (!previewRange || !selectedFrom) return false;
    const day = startOfDay2(date);
    return !isSameDay(day, selectedFrom) && !isBefore(day, previewRange.from) && !isBefore(previewRange.to, day);
  };
  const handleDayClick = (date) => {
    const clickedDate = toIsoDate(date);
    const start = value.endDate ? void 0 : parseIsoDate(value.startDate);
    setHoveredDate(void 0);
    if (!start) {
      onChange({ startDate: clickedDate, endDate: "" });
      return;
    }
    const next = isBefore(startOfDay2(date), startOfDay2(start)) ? { startDate: clickedDate, endDate: toIsoDate(start) } : { startDate: value.startDate, endDate: clickedDate };
    onChange(next);
    setOpen(false);
  };
  return /* @__PURE__ */ jsxs18(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx20(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs18(Button, { type: "button", variant: "outline", className: cn("h-10 w-full justify-start truncate bg-transparent px-3 text-left font-normal", !hasValue && "text-muted-foreground", className), children: [
      /* @__PURE__ */ jsx20(CalendarIcon2, { className: "mr-2 h-4 w-4 shrink-0" }),
      /* @__PURE__ */ jsx20("span", { className: "truncate", children: formatRangeLabel(value.startDate, value.endDate, placeholder) })
    ] }) }),
    /* @__PURE__ */ jsx20(PopoverContent, { className: "w-auto p-0", align: "start", children: /* @__PURE__ */ jsx20(
      Calendar,
      {
        mode: "range",
        selected,
        defaultMonth: selected?.from ?? selected?.to,
        onDayClick: handleDayClick,
        onDayMouseEnter: (date) => {
          if (value.startDate && !value.endDate) setHoveredDate(date);
        },
        onDayMouseLeave: () => setHoveredDate(void 0),
        modifiers: { rangePreview: isPreviewDate },
        modifiersClassNames: { rangePreview: "[&>button]:bg-primary/20 [&>button]:text-foreground" }
      }
    ) })
  ] });
}
var DateRangeCalendar = React3.memo(DateRangeCalendarImpl);
DateRangeCalendar.displayName = "DateRangeCalendar";

// src/react/ui/preset-date-range-filter.tsx
import { Fragment as Fragment4, jsx as jsx21, jsxs as jsxs19 } from "react/jsx-runtime";
var iso = (date) => format4(date, "yyyy-MM-dd");
var lastDaysPreset = (days3, label = `\xDAltimos ${days3} dias`, icon = CalendarDays) => ({
  key: `last-${days3}d`,
  label,
  icon,
  getRange: () => ({ startDate: iso(subDays(/* @__PURE__ */ new Date(), days3)), endDate: iso(/* @__PURE__ */ new Date()) })
});
var DATE_PRESET = {
  today: { key: "today", label: "Hoje", icon: Sparkles, getRange: () => ({ startDate: iso(/* @__PURE__ */ new Date()), endDate: iso(/* @__PURE__ */ new Date()) }) },
  week: lastDaysPreset(7, "\xDAltima semana", CalendarDays),
  month: {
    key: "month",
    label: "\xDAltimo m\xEAs",
    icon: CalendarRange,
    getRange: () => ({ startDate: iso(subMonths(/* @__PURE__ */ new Date(), 1)), endDate: iso(/* @__PURE__ */ new Date()) })
  }
};
var DEFAULT_DATE_PRESETS = [DATE_PRESET.today, DATE_PRESET.week, DATE_PRESET.month];
var isPresetActive = (preset, value) => {
  const range = preset.getRange();
  return value.startDate === range.startDate && value.endDate === range.endDate;
};
function PresetDateRangeFilter({ startDate, endDate, onChange, emptyLabel = "Selecionar per\xEDodo", presets = DEFAULT_DATE_PRESETS, className }) {
  const hasValue = Boolean(startDate || endDate);
  return /* @__PURE__ */ jsxs19(Popover, { children: [
    /* @__PURE__ */ jsx21(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs19(
      Button,
      {
        type: "button",
        variant: "outline",
        className: cn(
          "h-10 w-full justify-start truncate px-3 text-left font-normal",
          hasValue ? "border-primary/30 bg-primary/5 text-foreground" : "bg-transparent text-muted-foreground",
          className
        ),
        children: [
          /* @__PURE__ */ jsx21(Calendar2, { className: cn("mr-2 h-4 w-4 shrink-0", hasValue ? "text-primary" : "opacity-40"), "aria-hidden": true }),
          /* @__PURE__ */ jsx21("span", { className: "truncate text-sm", children: formatRangeLabel(startDate, endDate, emptyLabel) })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxs19(PopoverContent, { className: "w-[340px] overflow-hidden p-0", align: "start", children: [
      /* @__PURE__ */ jsxs19("div", { className: "space-y-2 p-3", children: [
        /* @__PURE__ */ jsx21("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Per\xEDodo personalizado" }),
        /* @__PURE__ */ jsx21(DateRangeCalendar, { value: { startDate, endDate }, onChange, placeholder: "Selecionar per\xEDodo" })
      ] }),
      (presets.length > 0 || hasValue) && /* @__PURE__ */ jsx21("div", { className: "mx-3 h-px bg-border" }),
      /* @__PURE__ */ jsxs19("div", { className: "space-y-2 p-3", children: [
        presets.length > 0 && /* @__PURE__ */ jsxs19(Fragment4, { children: [
          /* @__PURE__ */ jsx21("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Atalhos" }),
          /* @__PURE__ */ jsx21("div", { className: "grid grid-cols-3 gap-2", children: presets.map((preset) => {
            const active = isPresetActive(preset, { startDate, endDate });
            const Icon = preset.icon;
            return /* @__PURE__ */ jsxs19(
              "button",
              {
                type: "button",
                "aria-pressed": active,
                onClick: () => onChange(preset.getRange()),
                className: cn(
                  "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs transition-all",
                  active ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "border-border text-muted-foreground hover:border-primary/30 hover:bg-primary/5 hover:text-foreground"
                ),
                children: [
                  /* @__PURE__ */ jsx21(Icon, { size: 15, className: active ? "opacity-90" : "opacity-50", "aria-hidden": true }),
                  /* @__PURE__ */ jsx21("span", { className: cn("text-center font-medium leading-none", active && "font-semibold"), children: preset.label })
                ]
              },
              preset.key
            );
          }) })
        ] }),
        hasValue && /* @__PURE__ */ jsx21(
          "button",
          {
            type: "button",
            onClick: () => onChange({ startDate: "", endDate: "" }),
            className: "w-full pt-0.5 text-center text-[10px] text-muted-foreground/50 transition-colors hover:text-destructive",
            children: "Limpar per\xEDodo"
          }
        )
      ] })
    ] })
  ] });
}

// src/react/motion/AnimatedNumber.tsx
import { useEffect as useEffect6, useState as useState9 } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { jsx as jsx22 } from "react/jsx-runtime";
var defaultFormatter = (value) => Math.round(value).toLocaleString("pt-BR");
function AnimatedNumber({ value, formatter = defaultFormatter, className, duration = 0.45 }) {
  const motionValue = useMotionValue(value);
  const reduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState9(value);
  useEffect6(() => {
    const controls = animate(motionValue, value, {
      duration: reduceMotion ? 0 : duration,
      ease: "easeOut",
      onUpdate: (latest) => setDisplayValue(latest)
    });
    return () => controls.stop();
  }, [value, duration, motionValue, reduceMotion]);
  return /* @__PURE__ */ jsx22("span", { className, children: formatter(displayValue) });
}

// src/react/list/FilterGroup.tsx
import { jsx as jsx23, jsxs as jsxs20 } from "react/jsx-runtime";
function FilterGroup({ label, children, className }) {
  return /* @__PURE__ */ jsxs20("div", { className: cn("flex flex-col gap-2", className), children: [
    /* @__PURE__ */ jsx23(Label, { className: "text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: label }),
    children
  ] });
}

// src/integrations/ia/features/ai/jev-usage.ts
var jevUsageRangeQuery = usageRangeQuery;

// src/integrations/ia/features/ai/hooks/useJevUsage.ts
import { useEffect as useEffect7 } from "react";
import { useQuery as useQuery4, useQueryClient as useQueryClient4 } from "@tanstack/react-query";

// src/integrations/ia/ai/jev-usage.ts
var JEV_USAGE_UPDATED_EVENT = "jev-usage-updated";

// src/integrations/ia/features/ai/hooks/useJevUsage.ts
var queryKey = [AI_QUERY_KEY, "usage", "jev"];
function useJevUsage(query) {
  const queryClient = useQueryClient4();
  useEffect7(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const refresh = () => void queryClient.invalidateQueries({ queryKey });
    channel.bind(JEV_USAGE_UPDATED_EVENT, refresh);
    channel.bind("pusher:subscription_succeeded", refresh);
    return () => {
      channel.unbind(JEV_USAGE_UPDATED_EVENT, refresh);
      channel.unbind("pusher:subscription_succeeded", refresh);
      releaseChannel(name3);
    };
  }, [queryClient]);
  return useQuery4({
    queryKey: [...queryKey, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/ai/providers/jev/usage", { params: query })).data),
    enabled: query !== null
  });
}

// src/integrations/ia/features/ai/hooks/useUsageKeyFilter.ts
import { useMemo as useMemo4 } from "react";

// src/react/hooks/useUrlFilters.ts
import { useCallback as useCallback2, useMemo as useMemo3, useState as useState10, useSyncExternalStore } from "react";
var URL_FILTERS_CHANGE_EVENT = "opex:url-filters-change";
function allowedValue(value, allowed) {
  return !allowed || allowed.includes(value);
}
var urlFilterCodecs = {
  string(allowed) {
    return {
      parse: (raw, fallback) => raw !== null && allowedValue(raw, allowed) ? raw : fallback,
      serialize: (value) => value
    };
  },
  strings(allowed) {
    return {
      parse: (raw, fallback) => {
        if (raw === null) return fallback;
        if (!raw) return [];
        return raw.split(",").map((value) => value.trim()).filter((value) => Boolean(value) && allowedValue(value, allowed));
      },
      serialize: (value) => value.join(",")
    };
  },
  /** Liga/desliga: só `true` vai para a URL; ausente ou outro valor é o padrão. */
  boolean() {
    return {
      parse: (raw, fallback) => raw === null ? fallback : raw === "true",
      serialize: (value) => value ? "true" : ""
    };
  },
  booleans() {
    return {
      parse: (raw, fallback) => {
        if (raw === null) return fallback;
        if (!raw) return [];
        return raw.split(",").map((value) => value.trim()).filter((value) => value === "true" || value === "false").map((value) => value === "true");
      },
      serialize: (value) => value.map(String).join(",")
    };
  }
};
function subscribe(onStoreChange) {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener(URL_FILTERS_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener(URL_FILTERS_CHANGE_EVENT, onStoreChange);
  };
}
function getSnapshot() {
  return window.location.search;
}
function getServerSnapshot() {
  return "";
}
function valuesEqual(left, right) {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }
  return left === right;
}
function parseUrlFilters(search, defaults, schema) {
  const params = new URLSearchParams(search);
  const parsed = { ...defaults };
  for (const key2 of Object.keys(schema)) {
    parsed[key2] = schema[key2].parse(params.get(String(key2)), defaults[key2]);
  }
  return parsed;
}
function serializeUrlFilters(search, values, defaults, schema) {
  const params = new URLSearchParams(search);
  for (const key2 of Object.keys(schema)) {
    const param = String(key2);
    params.delete(param);
    if (!valuesEqual(values[key2], defaults[key2])) {
      params.set(param, schema[key2].serialize(values[key2]));
    }
  }
  return params.toString();
}
function useUrlFilters(defaults, schema, getFallback, navigationSearch) {
  const browserSearch = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const normalizedNavigationSearch = useMemo3(() => {
    if (navigationSearch === void 0) return void 0;
    const serialized = navigationSearch.startsWith("?") ? navigationSearch.slice(1) : navigationSearch;
    return serialized ? `?${serialized}` : "";
  }, [navigationSearch]);
  const [optimisticSearch, setOptimisticSearch] = useState10(null);
  const [canUseFallback, setCanUseFallback] = useState10(true);
  const [lastNavigationSearch, setLastNavigationSearch] = useState10(normalizedNavigationSearch);
  if (lastNavigationSearch !== normalizedNavigationSearch) {
    setLastNavigationSearch(normalizedNavigationSearch);
    setOptimisticSearch(null);
  }
  const search = normalizedNavigationSearch === void 0 ? browserSearch : optimisticSearch ?? normalizedNavigationSearch;
  const parseCurrent = useCallback2((currentSearch) => {
    const params = new URLSearchParams(currentSearch);
    const hasExplicitValue = Object.keys(schema).some((key2) => params.has(String(key2)));
    const base2 = hasExplicitValue || !canUseFallback ? defaults : getFallback?.() ?? defaults;
    return parseUrlFilters(currentSearch, base2, schema);
  }, [canUseFallback, defaults, getFallback, schema]);
  const values = useMemo3(() => parseCurrent(search), [parseCurrent, search]);
  const setValues = useCallback2((next) => {
    const current = parseCurrent(search);
    const resolved = typeof next === "function" ? next(current) : next;
    setCanUseFallback(false);
    const nextSearch = serializeUrlFilters(search, resolved, defaults, schema);
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    if (normalizedNavigationSearch !== void 0) {
      setOptimisticSearch(nextSearch ? `?${nextSearch}` : "");
    }
    window.history.replaceState(window.history.state, "", nextUrl);
    window.dispatchEvent(new Event(URL_FILTERS_CHANGE_EVENT));
  }, [defaults, normalizedNavigationSearch, parseCurrent, schema, search]);
  const reset = useCallback2(() => setValues(defaults), [defaults, setValues]);
  return [values, setValues, reset];
}

// src/integrations/ia/features/ai/hooks/useUsageKeyFilter.ts
var DEFAULTS = { usageKey: USAGE_KEY_ALL };
var SCHEMA = { usageKey: urlFilterCodecs.string() };
function useUsageKeyFilter(provider) {
  const [state, setState] = useUrlFilters(DEFAULTS, SCHEMA);
  const keys = useAiApiKeys(provider);
  const value = provider === null ? USAGE_KEY_ALL : resolveUsageKey(state.usageKey, keys.data);
  const options = useMemo4(() => usageKeyOptions(keys.data ?? []), [keys.data]);
  return { value, options, setValue: (usageKey) => setState({ usageKey }), reset: () => setState(DEFAULTS) };
}

// src/integrations/ia/features/ai/components/UsageKeySelect.tsx
import { KeyRound as KeyRound2 } from "lucide-react";
import { jsx as jsx24, jsxs as jsxs21 } from "react/jsx-runtime";
var USAGE_FILTERS_GRID = "grid gap-3 md:grid-cols-2";
function UsageKeySelect({ value, options, onChange }) {
  return /* @__PURE__ */ jsx24(FilterGroup, { label: "Chave de API", children: /* @__PURE__ */ jsxs21(Select, { value, onValueChange: onChange, children: [
    /* @__PURE__ */ jsxs21(SelectTrigger, { className: "h-10 bg-transparent", "aria-label": "Chave de API", children: [
      /* @__PURE__ */ jsx24(KeyRound2, { className: "mr-2 h-4 w-4 text-primary opacity-50", "aria-hidden": true }),
      /* @__PURE__ */ jsx24(SelectValue, {})
    ] }),
    /* @__PURE__ */ jsx24(SelectContent, { children: options.map((option) => /* @__PURE__ */ jsx24(SelectItem, { value: option.value, children: option.label }, option.value)) })
  ] }) });
}

// src/integrations/ia/features/ai/hooks/useUsageRange.ts
import { useMemo as useMemo5 } from "react";
var RANGE_SCHEMA = { usageFrom: urlFilterCodecs.string(), usageTo: urlFilterCodecs.string() };
function useUsageRange() {
  const defaults = useMemo5(() => {
    const period = DATE_PRESET.month.getRange();
    return { usageFrom: period.startDate, usageTo: period.endDate };
  }, []);
  const [range, setRange] = useUrlFilters(defaults, RANGE_SCHEMA);
  return { range, setRange, defaults };
}

// src/integrations/ia/features/ai/components/UsageBreakdownTable.tsx
import { jsx as jsx25, jsxs as jsxs22 } from "react/jsx-runtime";
var HEADER = "p-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground";
var CELL = "p-2 align-middle";
function Tokens({ value }) {
  return value === null ? /* @__PURE__ */ jsx25("span", { className: "text-muted-foreground", title: "M\xE9trica n\xE3o informada", children: "\u2014" }) : /* @__PURE__ */ jsx25("span", { title: formatTokens(value), children: /* @__PURE__ */ jsx25(AnimatedNumber, { value, formatter: formatTokensCompact, duration: 0.2 }) });
}
function Cost({ value }) {
  return value === null ? /* @__PURE__ */ jsx25("span", { className: "text-muted-foreground", title: "M\xE9trica n\xE3o informada", children: "\u2014" }) : /* @__PURE__ */ jsx25(AnimatedNumber, { value, formatter: formatUsd, duration: 0.2 });
}
function Row({ label, row, bold, showCost }) {
  return /* @__PURE__ */ jsxs22("tr", { className: bold ? "border-t bg-muted/30 font-semibold" : "border-t", children: [
    /* @__PURE__ */ jsx25("td", { className: CELL, children: label }),
    /* @__PURE__ */ jsx25("td", { className: `${CELL} tabular-nums`, children: row.requests.toLocaleString("pt-BR") }),
    /* @__PURE__ */ jsx25("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx25(Tokens, { value: row.inputTokens }) }),
    /* @__PURE__ */ jsx25("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx25(Tokens, { value: row.outputTokens }) }),
    /* @__PURE__ */ jsx25("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx25(Tokens, { value: row.totalTokens }) }),
    showCost && /* @__PURE__ */ jsx25("td", { className: `${CELL} tabular-nums`, children: /* @__PURE__ */ jsx25(Cost, { value: row.costUsd }) })
  ] });
}
function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost = true }) {
  return /* @__PURE__ */ jsx25("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs22("table", { className: "w-full text-sm", children: [
    /* @__PURE__ */ jsx25("thead", { children: /* @__PURE__ */ jsxs22("tr", { children: [
      /* @__PURE__ */ jsx25("th", { className: HEADER, children: firstColumnLabel }),
      /* @__PURE__ */ jsx25("th", { className: HEADER, children: "Chamadas" }),
      /* @__PURE__ */ jsx25("th", { className: HEADER, children: "Entrada" }),
      /* @__PURE__ */ jsx25("th", { className: HEADER, children: "Sa\xEDda" }),
      /* @__PURE__ */ jsx25("th", { className: HEADER, children: "Total" }),
      showCost && /* @__PURE__ */ jsx25("th", { className: HEADER, children: "Custo (USD)" })
    ] }) }),
    /* @__PURE__ */ jsxs22("tbody", { children: [
      rows.map((row) => /* @__PURE__ */ jsx25(Row, { label: row.label, row, showCost }, row.key)),
      /* @__PURE__ */ jsx25(Row, { label: "Total", row: total, bold: true, showCost })
    ] })
  ] }) });
}

// src/integrations/ia/features/ai/components/UsageRefreshButton.tsx
import { motion as motion10, useReducedMotion as useReducedMotion2 } from "framer-motion";
import { RefreshCw as RefreshCw2 } from "lucide-react";
import { jsx as jsx26, jsxs as jsxs23 } from "react/jsx-runtime";
function UsageRefreshButton({ fetching, disabled = false, onClick }) {
  const reducedMotion = useReducedMotion2();
  return /* @__PURE__ */ jsxs23(Button, { type: "button", variant: "outline", size: "sm", disabled: fetching || disabled, onClick, children: [
    /* @__PURE__ */ jsx26(
      motion10.span,
      {
        className: "mr-2 inline-flex",
        animate: { rotate: fetching && !reducedMotion ? 360 : 0 },
        transition: fetching && !reducedMotion ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 },
        children: /* @__PURE__ */ jsx26(RefreshCw2, { className: "h-4 w-4", "aria-hidden": true })
      }
    ),
    "Atualizar"
  ] });
}

// src/integrations/ia/features/ai/components/JevUsageCard.tsx
import { jsx as jsx27, jsxs as jsxs24 } from "react/jsx-runtime";
function Metric({ label, value, cost = false }) {
  return /* @__PURE__ */ jsxs24("div", { className: "rounded-lg border bg-muted/30 p-4", children: [
    /* @__PURE__ */ jsx27("p", { className: "text-xs text-muted-foreground", children: label }),
    /* @__PURE__ */ jsx27("p", { className: "mt-2 break-words text-lg font-semibold tabular-nums", children: value === null ? /* @__PURE__ */ jsx27("span", { title: "M\xE9trica n\xE3o informada", children: "N\xE3o informado" }) : /* @__PURE__ */ jsx27(AnimatedNumber, { value, formatter: cost ? formatUsd : void 0, duration: 0.2 }) })
  ] });
}
function JevUsageCard() {
  const reducedMotion = useReducedMotion3();
  const { range, setRange, defaults } = useUsageRange();
  const usageKey = useUsageKeyFilter("jev");
  const query = useMemo6(() => withUsageKey(jevUsageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  const usage = useJevUsage(query);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.requests ? "empty" : "data";
  return /* @__PURE__ */ jsxs24(Card, { children: [
    /* @__PURE__ */ jsxs24(CardHeader, { children: [
      /* @__PURE__ */ jsxs24("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs24(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx27(BarChart3, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Consumo do JEV"
        ] }),
        /* @__PURE__ */ jsx27(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })
      ] }),
      /* @__PURE__ */ jsx27("p", { className: "text-sm text-muted-foreground", children: "Logs retidos por 90 dias. Entrada: US$ 0,042 por milh\xE3o de tokens; sa\xEDda gratuita." })
    ] }),
    /* @__PURE__ */ jsxs24(CardContent, { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs24("div", { className: USAGE_FILTERS_GRID, children: [
        /* @__PURE__ */ jsx27(FilterGroup, { label: "Per\xEDodo", children: /* @__PURE__ */ jsx27(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => setRange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }),
        /* @__PURE__ */ jsx27(UsageKeySelect, { value: usageKey.value, options: usageKey.options, onChange: usageKey.setValue })
      ] }),
      /* @__PURE__ */ jsx27(AnimatePresence4, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs24(motion11.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [
        view === "invalid" && /* @__PURE__ */ jsx27(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim.", onRetry: () => setRange(defaults) }),
        view === "loading" && /* @__PURE__ */ jsxs24("div", { className: "space-y-4", role: "status", "aria-label": "Carregando consumo", children: [
          /* @__PURE__ */ jsxs24("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx27(Skeleton, { className: "h-24" }),
            /* @__PURE__ */ jsx27(Skeleton, { className: "h-24" })
          ] }),
          /* @__PURE__ */ jsxs24("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx27(Skeleton, { className: "h-8 w-full" }),
            /* @__PURE__ */ jsx27(Skeleton, { className: "h-8 w-full" }),
            /* @__PURE__ */ jsx27(Skeleton, { className: "h-8 w-full" })
          ] })
        ] }),
        view === "error" && /* @__PURE__ */ jsx27(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
        view === "empty" && /* @__PURE__ */ jsx27(EmptyState, { icon: BarChart3, title: "Nenhum uso do JEV neste per\xEDodo", description: "Selecione outro per\xEDodo ou outra chave para consultar o consumo.", actionLabel: "\xDAltimo m\xEAs", onAction: () => setRange(defaults) }),
        view === "data" && data && /* @__PURE__ */ jsxs24("div", { className: "space-y-4", children: [
          /* @__PURE__ */ jsxs24("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx27(Metric, { label: "Tokens totais", value: data.totalTokens }),
            /* @__PURE__ */ jsx27(Metric, { label: "Custo acumulado (USD)", value: data.costUsd, cost: true }),
            /* @__PURE__ */ jsx27(Metric, { label: "Tokens de entrada conhecidos", value: data.inputTokens }),
            /* @__PURE__ */ jsx27(Metric, { label: "Tokens de sa\xEDda conhecidos", value: data.outputTokens })
          ] }),
          /* @__PURE__ */ jsx27(
            UsageBreakdownTable,
            {
              firstColumnLabel: "Recurso",
              rows: data.features.map((row) => ({ key: row.feature, ...row })),
              total: { requests: data.requests, inputTokens: data.inputTokens, outputTokens: data.outputTokens, totalTokens: data.totalTokens, costUsd: data.costUsd }
            }
          ),
          /* @__PURE__ */ jsxs24("p", { className: "text-xs text-muted-foreground", children: [
            data.requests.toLocaleString("pt-BR"),
            " chamada(s) \xB7 ",
            data.failedRequests.toLocaleString("pt-BR"),
            " falha(s) na requisi\xE7\xE3o"
          ] }),
          data.reconstructedRequests > 0 && /* @__PURE__ */ jsxs24("p", { role: "note", className: "rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground", children: [
            "Parte deste consumo foi reconstru\xEDda por rateio; valores por per\xEDodo s\xE3o aproximados. ",
            data.reconstructedRequests.toLocaleString("pt-BR"),
            " registro(s) hist\xF3rico(s), sem separa\xE7\xE3o entre entrada e sa\xEDda."
          ] }),
          (data.missingTokenRequests > 0 || data.missingCostRequests > 0) && /* @__PURE__ */ jsxs24("p", { role: "note", className: "text-xs text-muted-foreground", children: [
            "Totais parciais: ",
            data.missingTokenRequests,
            " registro(s) sem tokens totais e ",
            data.missingCostRequests,
            " sem custo. M\xE9tricas desconhecidas n\xE3o s\xE3o consideradas zero."
          ] })
        ] })
      ] }, view) })
    ] })
  ] });
}

// src/integrations/ia/features/command-code-usage/components/CommandCodeSubscriptionCard.tsx
import Link2 from "next/link.js";
import { AnimatePresence as AnimatePresence6, motion as motion15, useReducedMotion as useReducedMotion8 } from "framer-motion";
import { CircleOff, Gauge, KeyRound as KeyRound3, TriangleAlert } from "lucide-react";

// src/react/metrics/PanelMessage.tsx
import { jsx as jsx28, jsxs as jsxs25 } from "react/jsx-runtime";
function PanelMessage({ icon: Icon, tone = "muted", title, description, children }) {
  const color = tone === "destructive" ? "text-destructive" : tone === "warning" ? "text-warning" : "text-muted-foreground";
  return /* @__PURE__ */ jsxs25("div", { className: "flex gap-2 rounded-md bg-muted/40 p-2 text-[11px]", role: tone === "muted" ? "status" : "alert", children: [
    /* @__PURE__ */ jsx28(Icon, { className: `mt-0.5 h-3.5 w-3.5 shrink-0 ${color}`, "aria-hidden": true }),
    /* @__PURE__ */ jsxs25("div", { className: "min-w-0 flex-1 space-y-1", children: [
      /* @__PURE__ */ jsx28("p", { className: "font-medium text-foreground", children: title }),
      description && /* @__PURE__ */ jsx28("p", { className: "text-muted-foreground", children: description }),
      children
    ] })
  ] });
}

// src/react/metrics/RefreshIconButton.tsx
import { motion as motion12, useReducedMotion as useReducedMotion4 } from "framer-motion";
import { RefreshCw as RefreshCw3 } from "lucide-react";
import { jsx as jsx29 } from "react/jsx-runtime";
function RefreshIconButton({ onClick, busy, disabled, ariaLabel }) {
  const reduceMotion = useReducedMotion4();
  return /* @__PURE__ */ jsx29(
    "button",
    {
      type: "button",
      onClick,
      disabled,
      "aria-label": ariaLabel,
      title: "Atualizar",
      className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60",
      children: /* @__PURE__ */ jsx29(motion12.span, { animate: busy && !reduceMotion ? { rotate: 360 } : { rotate: 0 }, transition: busy ? { duration: 0.8, repeat: Infinity, ease: "linear" } : { duration: 0 }, className: "flex", children: /* @__PURE__ */ jsx29(RefreshCw3, { className: "h-3.5 w-3.5", "aria-hidden": true }) })
    }
  );
}

// src/react/metrics/StaleBadge.tsx
import { Clock } from "lucide-react";
import { jsx as jsx30, jsxs as jsxs26 } from "react/jsx-runtime";
function StaleBadge({ title }) {
  return /* @__PURE__ */ jsxs26("span", { className: "flex shrink-0 items-center gap-0.5 rounded-sm bg-warning/15 px-1 text-[10px] text-warning", title, "data-testid": "stale-badge", children: [
    /* @__PURE__ */ jsx30(Clock, { className: "h-2.5 w-2.5", "aria-hidden": true }),
    "Desatualizado"
  ] });
}

// src/react/hooks/useNow.ts
import { useEffect as useEffect8, useState as useState11 } from "react";
function useNow(intervalMs = 1e3, active = true) {
  const [now, setNow] = useState11(() => Date.now());
  useEffect8(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, active]);
  return now;
}

// src/integrations/ia/features/subscription-usage/components/CycleUsageChart.tsx
import { useId as useId2 } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";

// src/react/metrics/charts/ChartDataTable.tsx
import { jsx as jsx31, jsxs as jsxs27 } from "react/jsx-runtime";
function ChartDataTable({
  label,
  columns,
  rows
}) {
  return /* @__PURE__ */ jsx31("div", { className: "sr-only", role: "group", "aria-label": label, children: /* @__PURE__ */ jsxs27("table", { children: [
    /* @__PURE__ */ jsx31("thead", { children: /* @__PURE__ */ jsx31("tr", { children: columns.map((column) => /* @__PURE__ */ jsx31("th", { scope: "col", children: column.label }, column.key)) }) }),
    /* @__PURE__ */ jsx31("tbody", { children: rows.map((row, index) => /* @__PURE__ */ jsx31("tr", { "data-barra": true, children: columns.map((column) => /* @__PURE__ */ jsx31("td", { children: row[column.key] }, column.key)) }, index)) })
  ] }) });
}

// src/react/metrics/charts/use-chart-animation.ts
import { useReducedMotion as useReducedMotion5 } from "framer-motion";
function useChartAnimation() {
  return !useReducedMotion5();
}

// src/react/ui/chart.tsx
import * as React4 from "react";
import * as RechartsPrimitive from "recharts";
import { Fragment as Fragment5, jsx as jsx32, jsxs as jsxs28 } from "react/jsx-runtime";
var THEMES = { light: "", dark: ".dark" };
var INITIAL_DIMENSION = { width: 320, height: 200 };
var ChartContext = React4.createContext(null);
function ChartContainer({
  id,
  className,
  children,
  config,
  initialDimension = INITIAL_DIMENSION,
  ...props
}) {
  const uniqueId = React4.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;
  return /* @__PURE__ */ jsx32(ChartContext.Provider, { value: { config }, children: /* @__PURE__ */ jsxs28(
    "div",
    {
      "data-slot": "chart",
      "data-chart": chartId,
      className: cn(
        "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsx32(ChartStyle, { id: chartId, config }),
        /* @__PURE__ */ jsx32(RechartsPrimitive.ResponsiveContainer, { initialDimension, children })
      ]
    }
  ) });
}
var ChartStyle = ({ id, config }) => {
  const colorConfig = Object.entries(config).filter(([, item]) => item.theme ?? item.color);
  if (!colorConfig.length) return null;
  return /* @__PURE__ */ jsx32(
    "style",
    {
      dangerouslySetInnerHTML: {
        __html: Object.entries(THEMES).map(
          ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig.map(([key2, itemConfig]) => {
            const color = itemConfig.theme?.[theme] ?? itemConfig.color;
            return color ? `  --color-${key2}: ${color};` : null;
          }).join("\n")}
}
`
        ).join("\n")
      }
    }
  );
};
var ChartTooltip = RechartsPrimitive.Tooltip;
function ChartTooltipFrame({ className, children }) {
  return /* @__PURE__ */ jsx32("div", { role: "tooltip", className: cn("grid min-w-[8rem] max-w-[280px] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl", className), children });
}

// src/integrations/ia/features/subscription-usage/constants.ts
var USAGE_DISPLAY_TIME_ZONE = "America/Sao_Paulo";

// src/integrations/ia/features/subscription-usage/cycle-logic.ts
var DAY_MS = 864e5;
var Y_TICK_MANTISSAS = [1, 2, 5];
var Y_MAX_TICKS = 6;
var Y_TICK_GAP = 0.08;
function cycleYTicks(yMax) {
  for (let index = 0; ; index++) {
    const step = Y_TICK_MANTISSAS[(index + 2) % 3] * 10 ** (Math.floor((index + 2) / 3) + 1);
    const ticks = /* @__PURE__ */ new Set([0]);
    if (100 >= yMax * Y_TICK_GAP) ticks.add(100);
    for (let value = step; value < yMax; value += step) {
      if (yMax - value >= yMax * Y_TICK_GAP) ticks.add(value);
    }
    if (ticks.size + 1 > Y_MAX_TICKS) continue;
    return [...[...ticks].sort((a, b) => a - b), yMax];
  }
}
function zonedParts(ms) {
  const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: USAGE_DISPLAY_TIME_ZONE, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms));
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}
function formatUsageDateTime(iso2) {
  const parts = zonedParts(Date.parse(iso2));
  return `${parts.day}/${parts.month} \xE0s ${parts.hour}:${parts.minute}`;
}
var MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function formatUsageDate(iso2) {
  const parts = zonedParts(Date.parse(iso2));
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]}`;
}
function axisDateLabel(ms) {
  return formatUsageDate(new Date(ms).toISOString()).toUpperCase();
}
function formatUsageFullDate(ms) {
  const parts = zonedParts(ms);
  return `${parts.day}/${parts.month}/${parts.year}`;
}
function cycleAxisTicks(startMs, endMs, crossingMs) {
  const span = endMs - startMs;
  const fixed = [{ t: startMs, highlight: false }, ...crossingMs !== null ? [{ t: crossingMs, highlight: true }] : [], { t: endMs, highlight: false }];
  const thirds = [startMs + span / 3, startMs + 2 * span / 3].filter((t) => fixed.every((tick) => Math.abs(tick.t - t) >= 3 * DAY_MS));
  return [...fixed, ...thirds.map((t) => ({ t, highlight: false }))].sort((a, b) => a.t - b.t);
}
function formatUsagePercent(value, digits = 1) {
  return `${value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}
function formatUsageUsd(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "USD" });
}
function isUsageStale(checkedAt, nowMs, staleAfterMs) {
  const at = Date.parse(checkedAt);
  return Number.isFinite(at) && nowMs - at > staleAfterMs;
}
function usageStatusLine(data) {
  if (data.limitReached) return { text: "Limite mensal atingido", tone: "destructive" };
  if (data.forecast?.crossesAt) return { text: `No ritmo atual, atinge o limite em ${formatUsageDate(data.forecast.crossesAt)}`, tone: "warning" };
  if (data.forecast?.projectedPercent !== null && data.forecast?.projectedPercent !== void 0) return { text: `Previs\xE3o de ${formatUsagePercent(data.forecast.projectedPercent)} at\xE9 a renova\xE7\xE3o`, tone: "muted" };
  return null;
}

// src/react/metrics/charts/palette.ts
var SEMANTIC_COLORS = {
  green: "var(--chart-positive-1)",
  blue: "var(--chart-positive-2)",
  purple: "var(--chart-info-1)",
  pink: "var(--chart-info-2)",
  white: "var(--chart-info-3)",
  red: "var(--chart-negative-1)",
  orange: "var(--chart-negative-2)",
  yellow: "var(--chart-negative-3)"
};
var SINGLE_MEASURE_COLOR = SEMANTIC_COLORS.purple;

// src/integrations/ia/features/subscription-usage/components/chart-style.ts
var CHART_USAGE_COLOR = SEMANTIC_COLORS.green;
var CHART_FORECAST_COLOR = SEMANTIC_COLORS.yellow;
var CHART_CEILING_COLOR = "var(--color-foreground)";
var CHART_CEILING_OPACITY = 0.7;
var CHART_CEILING_DASH = "2 4";
var CHART_GRID_COLOR = "var(--color-border)";
var CHART_GRID_OPACITY = 0.5;
var CHART_MUTED_COLOR = "var(--color-muted-foreground)";
var CHART_CARD_COLOR = "var(--color-card)";

// src/integrations/ia/features/subscription-usage/components/CycleAxisStrip.tsx
import { usePlotArea, useXAxisScale } from "recharts";

// src/integrations/ia/features/subscription-usage/components/layout.ts
var USAGE_CHART_HEIGHT = 260;
var USAGE_WINDOWS_GRID = "grid gap-3 sm:grid-cols-3";
var USAGE_HEADER_ROW = "flex flex-wrap items-start justify-between gap-3";
var USAGE_AXIS_STRIP_HEIGHT = 24;

// src/integrations/ia/features/subscription-usage/components/CycleAxisStrip.tsx
import { jsx as jsx33, jsxs as jsxs29 } from "react/jsx-runtime";
function CycleAxisStrip({ ticks }) {
  const plot = usePlotArea();
  const scale = useXAxisScale();
  if (!plot || !scale) return null;
  const top = plot.y + plot.height + 10;
  const left = plot.x;
  const right = plot.x + plot.width;
  return /* @__PURE__ */ jsxs29("g", { "data-usage-axis": true, children: [
    /* @__PURE__ */ jsx33("rect", { x: left, y: top, width: plot.width, height: USAGE_AXIS_STRIP_HEIGHT, rx: 6, fill: CHART_GRID_COLOR, fillOpacity: 0.25, stroke: CHART_GRID_COLOR }),
    ticks.map((tick, index) => {
      const x = Number(scale(tick.t));
      const first = index === 0;
      const last = index === ticks.length - 1;
      const anchor = first ? "start" : last ? "end" : "middle";
      return /* @__PURE__ */ jsx33(
        "text",
        {
          x: first ? Math.max(left + 8, x) : last ? Math.min(right - 8, x) : x,
          y: top + USAGE_AXIS_STRIP_HEIGHT / 2,
          dominantBaseline: "central",
          textAnchor: anchor,
          fontSize: 10,
          fontWeight: tick.highlight ? 700 : 500,
          letterSpacing: "0.04em",
          fill: tick.highlight ? CHART_FORECAST_COLOR : CHART_MUTED_COLOR,
          "data-usage-tick": tick.highlight ? "crossing" : "date",
          children: axisDateLabel(tick.t)
        },
        tick.t
      );
    })
  ] });
}

// src/integrations/ia/features/subscription-usage/components/LegendBar.tsx
import { jsx as jsx34 } from "react/jsx-runtime";
function LegendBar({ color, dotted = false }) {
  if (dotted) {
    return /* @__PURE__ */ jsx34("span", { className: "inline-flex h-3 w-[3px] shrink-0 flex-col justify-between", "aria-hidden": true, children: [0, 1, 2].map((index) => /* @__PURE__ */ jsx34("span", { className: "block h-[2px] w-[3px] rounded-full", style: { backgroundColor: color } }, index)) });
  }
  return /* @__PURE__ */ jsx34("span", { className: "inline-block h-3 w-[3px] shrink-0 rounded-full", style: { backgroundColor: color }, "aria-hidden": true });
}

// src/integrations/ia/features/subscription-usage/components/CycleChartTooltip.tsx
import { jsx as jsx35, jsxs as jsxs30 } from "react/jsx-runtime";
function CycleChartTooltip({ active, label, points }) {
  if (!active || typeof label !== "number") return null;
  const point = points.find((item) => item.t === label);
  if (!point) return null;
  const rows = [];
  if (point.dayPercent !== null) rows.push({ key: "day", label: "Uso do dia", value: formatUsagePercent(point.dayPercent, 2) });
  if (point.usage !== null) rows.push({ key: "usage", label: "Acumulado", value: formatUsagePercent(point.usage), color: CHART_USAGE_COLOR });
  if (point.dayForecast !== null) rows.push({ key: "dayForecast", label: "Previs\xE3o do dia", value: formatUsagePercent(point.dayForecast, 2) });
  if (point.forecast !== null && point.usage === null) rows.push({ key: "forecast", label: "Acumulado previsto", value: formatUsagePercent(point.forecast), color: CHART_FORECAST_COLOR });
  return /* @__PURE__ */ jsxs30(ChartTooltipFrame, { children: [
    /* @__PURE__ */ jsx35("span", { className: "font-medium text-foreground", children: formatUsageFullDate(Date.parse(`${point.date}T12:00:00.000Z`)) }),
    rows.length === 0 ? /* @__PURE__ */ jsx35("p", { className: "text-muted-foreground", children: "Sem dados" }) : /* @__PURE__ */ jsx35("div", { className: "grid gap-1.5", children: rows.map((row) => /* @__PURE__ */ jsxs30("div", { className: "flex items-center gap-2", "data-usage-tooltip-row": row.key, children: [
      row.color ? /* @__PURE__ */ jsx35(LegendBar, { color: row.color }) : /* @__PURE__ */ jsx35("span", { className: "w-[3px] shrink-0", "aria-hidden": true }),
      /* @__PURE__ */ jsx35("span", { className: "flex-1 text-muted-foreground", children: row.label }),
      /* @__PURE__ */ jsx35("span", { className: "font-mono font-medium text-foreground tabular-nums", children: row.value })
    ] }, row.key)) })
  ] });
}

// src/integrations/ia/features/subscription-usage/components/CycleUsageChart.tsx
import { jsx as jsx36, jsxs as jsxs31 } from "react/jsx-runtime";
var CONFIG = {
  usage: { label: "Uso", color: CHART_USAGE_COLOR },
  forecast: { label: "Previs\xE3o", color: CHART_FORECAST_COLOR }
};
var TABLE_COLUMNS = [
  { key: "date", label: "Data" },
  { key: "day", label: "Uso do dia" },
  { key: "usage", label: "Acumulado" },
  { key: "dayForecast", label: "Previs\xE3o do dia" },
  { key: "forecast", label: "Previs\xE3o" }
];
var LEGEND = [
  { key: "usage", label: "Uso", color: CHART_USAGE_COLOR, dotted: false },
  { key: "forecast", label: "Previs\xE3o", color: CHART_FORECAST_COLOR, dotted: false },
  { key: "ceiling", label: "Teto mensal", color: CHART_CEILING_COLOR, dotted: true }
];
var pct = (value) => value === null ? "\u2014" : formatUsagePercent(value);
var hollow = (color) => ({ r: 4.5, fill: CHART_CARD_COLOR, stroke: color, strokeWidth: 2 });
function CycleUsageChart({ chart, dailyAverage, subject }) {
  const animate2 = useChartAnimation();
  const id = useId2().replace(/[^a-zA-Z0-9]/g, "");
  const startMs = Date.parse(chart.cycle.startsAt);
  const endMs = Date.parse(chart.cycle.endsAt);
  const ticks = cycleYTicks(chart.yMax);
  const axisTicks = cycleAxisTicks(startMs, endMs, chart.crossing?.t ?? null);
  const ariaLabel = chart.cycle.current ? `Uso acumulado do ciclo atual da assinatura ${subject}` : `Uso acumulado do ciclo da assinatura ${subject}`;
  return /* @__PURE__ */ jsxs31("div", { className: "space-y-3", children: [
    !chart.cycle.current && /* @__PURE__ */ jsxs31("p", { className: "text-xs text-muted-foreground", "data-usage-cycle": "past", children: [
      "Ciclo de ",
      formatUsageDate(chart.cycle.startsAt),
      " a ",
      formatUsageDate(chart.cycle.endsAt)
    ] }),
    /* @__PURE__ */ jsxs31("div", { className: "relative", children: [
      /* @__PURE__ */ jsx36(ChartContainer, { config: CONFIG, role: "img", "aria-label": ariaLabel, className: "aspect-auto w-full", style: { height: USAGE_CHART_HEIGHT }, children: /* @__PURE__ */ jsxs31(ComposedChart, { data: chart.points, margin: { top: 24, right: 24, bottom: USAGE_AXIS_STRIP_HEIGHT + 12, left: 0 }, children: [
        /* @__PURE__ */ jsxs31("defs", { children: [
          /* @__PURE__ */ jsxs31("linearGradient", { id: `usage-area-${id}`, x1: "0", y1: "0", x2: "0", y2: "1", children: [
            /* @__PURE__ */ jsx36("stop", { offset: "0%", stopColor: CHART_USAGE_COLOR, stopOpacity: 0.18 }),
            /* @__PURE__ */ jsx36("stop", { offset: "100%", stopColor: CHART_USAGE_COLOR, stopOpacity: 0 })
          ] }),
          /* @__PURE__ */ jsx36("pattern", { id: `usage-hatch-${id}`, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)", children: /* @__PURE__ */ jsx36("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: CHART_FORECAST_COLOR, strokeOpacity: 0.14, strokeWidth: 2 }) })
        ] }),
        /* @__PURE__ */ jsx36(CartesianGrid, { vertical: false, stroke: CHART_GRID_COLOR, strokeOpacity: CHART_GRID_OPACITY }),
        /* @__PURE__ */ jsx36(XAxis, { dataKey: "t", type: "number", scale: "time", domain: [startMs, endMs], hide: true }),
        /* @__PURE__ */ jsx36(YAxis, { domain: [0, chart.yMax], ticks, width: 44, tickLine: false, axisLine: false, tick: { fontSize: 11, fill: CHART_MUTED_COLOR }, tickFormatter: (value) => `${value}%` }),
        /* @__PURE__ */ jsx36(ChartTooltip, { cursor: { stroke: CHART_GRID_COLOR }, content: /* @__PURE__ */ jsx36(CycleChartTooltip, { points: chart.points }) }),
        /* @__PURE__ */ jsx36(ReferenceLine, { y: 100, stroke: CHART_CEILING_COLOR, strokeOpacity: CHART_CEILING_OPACITY, strokeWidth: 1.5, strokeDasharray: CHART_CEILING_DASH }),
        chart.today && /* @__PURE__ */ jsx36(ReferenceLine, { x: chart.today.t, stroke: CHART_GRID_COLOR, strokeDasharray: "3 3" }),
        chart.crossing && /* @__PURE__ */ jsx36(ReferenceLine, { x: chart.crossing.t, stroke: CHART_GRID_COLOR, strokeDasharray: "3 3" }),
        /* @__PURE__ */ jsx36(Area, { type: "linear", dataKey: "forecast", stroke: "none", fill: `url(#usage-hatch-${id})`, connectNulls: true, isAnimationActive: animate2, activeDot: false }),
        /* @__PURE__ */ jsx36(Area, { type: "monotone", dataKey: "usage", stroke: CHART_USAGE_COLOR, strokeWidth: 2, fill: `url(#usage-area-${id})`, dot: false, activeDot: false, connectNulls: false, isAnimationActive: animate2 }),
        /* @__PURE__ */ jsx36(Line, { type: "linear", dataKey: "forecast", stroke: CHART_FORECAST_COLOR, strokeWidth: 2, dot: false, activeDot: false, connectNulls: true, isAnimationActive: animate2 }),
        chart.today && /* @__PURE__ */ jsx36(ReferenceDot, { x: chart.today.t, y: chart.today.percent, ...hollow(CHART_USAGE_COLOR) }),
        chart.crossing && /* @__PURE__ */ jsx36(ReferenceDot, { x: chart.crossing.t, y: chart.crossing.value, ...hollow(CHART_FORECAST_COLOR) }),
        chart.forecastEnd && /* @__PURE__ */ jsx36(
          ReferenceDot,
          {
            x: chart.forecastEnd.t,
            y: chart.forecastEnd.percent,
            ...hollow(CHART_FORECAST_COLOR),
            label: { value: formatUsagePercent(chart.forecastEnd.percent, 0), position: "top", offset: 10, fill: CHART_FORECAST_COLOR, fontSize: 11, fontWeight: 700 }
          }
        ),
        /* @__PURE__ */ jsx36(CycleAxisStrip, { ticks: axisTicks })
      ] }) }),
      /* @__PURE__ */ jsx36(
        ChartDataTable,
        {
          label: ariaLabel,
          columns: TABLE_COLUMNS,
          rows: chart.points.map((point) => ({ date: formatUsageFullDate(Date.parse(`${point.date}T12:00:00.000Z`)), day: pct(point.dayPercent), usage: pct(point.usage), dayForecast: pct(point.dayForecast), forecast: pct(point.forecast) }))
        }
      )
    ] }),
    /* @__PURE__ */ jsxs31("div", { className: "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground", children: [
      dailyAverage !== null ? /* @__PURE__ */ jsxs31("span", { "data-usage-average": true, children: [
        "M\xE9dia de ",
        /* @__PURE__ */ jsx36("strong", { className: "font-semibold text-foreground", children: formatUsagePercent(dailyAverage) }),
        " por dia"
      ] }) : /* @__PURE__ */ jsx36("span", {}),
      /* @__PURE__ */ jsx36("ul", { className: "flex flex-wrap items-center gap-4", "aria-label": "Legenda", children: LEGEND.map((item) => /* @__PURE__ */ jsxs31("li", { className: "flex items-center gap-1.5", "data-usage-legend": item.key, children: [
        /* @__PURE__ */ jsx36(LegendBar, { color: item.color, dotted: item.dotted }),
        item.label
      ] }, item.key)) })
    ] })
  ] });
}

// src/integrations/ia/features/subscription-usage/components/SubscriptionUsageHeader.tsx
import { AnimatePresence as AnimatePresence5, motion as motion13, useReducedMotion as useReducedMotion6 } from "framer-motion";
import { Fragment as Fragment6, jsx as jsx37, jsxs as jsxs32 } from "react/jsx-runtime";
var TONE_CLASSES = { warning: "text-warning font-medium", destructive: "text-destructive font-medium", muted: "text-muted-foreground" };
function SubscriptionUsageHeader({ view, label, renewalTitle, aside }) {
  const reduceMotion = useReducedMotion6();
  const status = usageStatusLine(view);
  return /* @__PURE__ */ jsxs32("div", { className: USAGE_HEADER_ROW, children: [
    /* @__PURE__ */ jsxs32("div", { className: "min-w-0 space-y-1", children: [
      /* @__PURE__ */ jsx37(AnimatedNumber, { value: view.monthPercent ?? 0, formatter: (value) => formatUsagePercent(value), className: "block font-mono text-3xl font-semibold text-foreground tabular-nums" }),
      /* @__PURE__ */ jsxs32("p", { className: "flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground", children: [
        /* @__PURE__ */ jsx37("span", { children: label }),
        view.cycle && /* @__PURE__ */ jsxs32(Fragment6, { children: [
          /* @__PURE__ */ jsx37("span", { "aria-hidden": true, children: "\xB7" }),
          /* @__PURE__ */ jsxs32("span", { title: renewalTitle ?? `Renova em ${formatUsageDateTime(view.cycle.endsAt)}`, "data-usage-renewal": true, children: [
            "Renova em ",
            formatUsageDate(view.cycle.endsAt)
          ] })
        ] }),
        /* @__PURE__ */ jsx37(AnimatePresence5, { mode: "wait", initial: false, children: status && /* @__PURE__ */ jsxs32(
          motion13.span,
          {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: reduceMotion ? 0 : 0.2 },
            className: "flex items-center gap-x-1.5",
            children: [
              /* @__PURE__ */ jsx37("span", { "aria-hidden": true, children: "\xB7" }),
              /* @__PURE__ */ jsx37("span", { className: cn(TONE_CLASSES[status.tone]), "data-usage-status": status.tone, children: status.text })
            ]
          },
          status.text
        ) })
      ] })
    ] }),
    aside
  ] });
}

// src/integrations/ia/features/subscription-usage/components/SubscriptionUsageSkeleton.tsx
import { jsx as jsx38, jsxs as jsxs33 } from "react/jsx-runtime";
function SubscriptionUsageSkeleton() {
  return /* @__PURE__ */ jsxs33("div", { className: "space-y-5", role: "status", "aria-label": "Carregando consumo da assinatura", children: [
    /* @__PURE__ */ jsxs33("div", { className: USAGE_HEADER_ROW, children: [
      /* @__PURE__ */ jsxs33("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx38(Skeleton, { className: "h-8 w-24" }),
        /* @__PURE__ */ jsx38(Skeleton, { className: "h-4 w-80" })
      ] }),
      /* @__PURE__ */ jsx38(Skeleton, { className: "mt-1 h-3 w-36" })
    ] }),
    /* @__PURE__ */ jsx38("div", { className: USAGE_WINDOWS_GRID, children: [0, 1, 2].map((index) => /* @__PURE__ */ jsxs33("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsx38(Skeleton, { className: "h-3 w-full" }),
      /* @__PURE__ */ jsx38(Skeleton, { className: "h-1.5 w-full" })
    ] }, index)) }),
    /* @__PURE__ */ jsxs33("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsx38(Skeleton, { className: "w-full", style: { height: USAGE_CHART_HEIGHT } }),
      /* @__PURE__ */ jsxs33("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsx38(Skeleton, { className: "h-4 w-40" }),
        /* @__PURE__ */ jsx38(Skeleton, { className: "h-4 w-56" })
      ] })
    ] })
  ] });
}

// src/react/metrics/UsageBar.tsx
import { motion as motion14, useReducedMotion as useReducedMotion7 } from "framer-motion";

// src/react/metrics/usage-level.ts
var USAGE_WARNING_PERCENT = 60;
var USAGE_CRITICAL_PERCENT = 85;
var USAGE_PULSE_PERCENT = 95;
function usageLevel(percent) {
  if (percent >= USAGE_CRITICAL_PERCENT) return "critical";
  if (percent >= USAGE_WARNING_PERCENT) return "warning";
  return "ok";
}
var USAGE_LEVEL_CLASSES = {
  ok: { bar: "bg-success", text: "text-success", dot: "bg-success" },
  warning: { bar: "bg-warning", text: "text-warning", dot: "bg-warning" },
  critical: { bar: "bg-destructive", text: "text-destructive", dot: "bg-destructive" }
};

// src/react/metrics/UsageBar.tsx
import { jsx as jsx39, jsxs as jsxs34 } from "react/jsx-runtime";
var percentFormatter = (fractionDigits) => (value) => fractionDigits > 0 ? `${value.toLocaleString("pt-BR", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}%` : `${Math.round(value)}%`;
var PRIMARY_CLASSES = { bar: "bg-primary", text: "text-primary" };
function UsageBar({ label, percent, ariaLabel, ariaValueText, detail, detailTitle, dataAttributes, fractionDigits = 0, tone = "level" }) {
  const reduceMotion = useReducedMotion7();
  const indeterminate = percent === null;
  const used = indeterminate ? 0 : Math.min(100, Math.max(0, percent));
  const level = usageLevel(used);
  const colors = tone === "primary" ? PRIMARY_CLASSES : USAGE_LEVEL_CLASSES[level];
  const pulse = tone === "level" && level === "critical" && used >= USAGE_PULSE_PERCENT && !reduceMotion;
  const stateAttributes = tone === "level" ? { "data-level": level } : { "data-tone": tone };
  return /* @__PURE__ */ jsxs34("div", { className: "space-y-1", ...stateAttributes, "data-indeterminate": indeterminate ? "true" : void 0, ...dataAttributes, children: [
    /* @__PURE__ */ jsxs34("div", { className: "flex items-baseline justify-between gap-2 text-[11px]", children: [
      /* @__PURE__ */ jsx39("span", { className: "truncate text-muted-foreground", children: label }),
      /* @__PURE__ */ jsxs34("span", { className: "flex shrink-0 items-baseline gap-1.5", children: [
        detail !== void 0 && detail !== null && /* @__PURE__ */ jsx39("span", { className: "text-[10px] text-muted-foreground", title: detailTitle, children: detail }),
        !indeterminate && /* @__PURE__ */ jsx39(AnimatedNumber, { value: used, formatter: percentFormatter(fractionDigits), className: cn("font-mono font-semibold tabular-nums transition-colors duration-300", colors.text) })
      ] })
    ] }),
    /* @__PURE__ */ jsx39(
      "div",
      {
        role: "progressbar",
        "aria-label": ariaLabel,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": indeterminate ? void 0 : Math.round(used),
        "aria-valuetext": ariaValueText,
        className: "relative h-1.5 w-full overflow-hidden rounded-full bg-muted",
        children: indeterminate ? /* @__PURE__ */ jsx39(
          motion14.div,
          {
            "data-indeterminate-bar": true,
            className: cn("absolute inset-y-0 w-[30%] rounded-full", colors.bar),
            initial: { left: reduceMotion ? "35%" : "-30%" },
            animate: { left: reduceMotion ? "35%" : ["-30%", "100%"] },
            transition: reduceMotion ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
          }
        ) : /* @__PURE__ */ jsx39(
          motion14.div,
          {
            className: cn("h-full rounded-full transition-colors duration-300", colors.bar),
            initial: { width: 0 },
            animate: { width: `${used}%`, opacity: pulse ? [1, 0.55, 1] : 1 },
            transition: {
              width: { duration: reduceMotion ? 0 : 0.6, ease: "easeOut" },
              opacity: pulse ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }
            }
          }
        )
      }
    )
  ] });
}

// src/integrations/ia/features/opencode-quota/logic.ts
var numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
var timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: SCHEDULE_TIMEZONE });
function formatResetIn(resetAt, now) {
  const ms = new Date(resetAt).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return "reiniciando\u2026";
  const minutes = Math.max(1, Math.ceil(ms / 6e4));
  const days3 = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const rest = minutes % 60;
  if (days3 > 0) return hours > 0 ? `${days3} d ${hours} h` : `${days3} d`;
  if (hours > 0) return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`;
  return `${rest} min`;
}

// src/integrations/ia/features/subscription-usage/components/UsageWindows.tsx
import { jsx as jsx40 } from "react/jsx-runtime";
function UsageWindows({ meters, now, subject }) {
  return /* @__PURE__ */ jsx40("div", { className: USAGE_WINDOWS_GRID, children: meters.map((meter) => {
    const resetIn = meter.resetsAt ? formatResetIn(meter.resetsAt, now) : null;
    return /* @__PURE__ */ jsx40(
      UsageBar,
      {
        label: meter.label,
        percent: meter.percent,
        fractionDigits: 1,
        ariaLabel: `${subject} ${meter.label}: ${formatUsagePercent(meter.percent)} usado${resetIn ? `, reinicia em ${resetIn}` : ""}`,
        detail: resetIn,
        detailTitle: meter.resetsAt ? `Reinicia em ${formatUsageDateTime(meter.resetsAt)}` : void 0,
        dataAttributes: { "data-usage-window": meter.id }
      },
      meter.id
    );
  }) });
}

// src/integrations/ia/features/command-code-usage/constants.ts
var COMMAND_CODE_USAGE_UPDATED_EVENT = "command-code-usage-updated";
var COMMAND_CODE_USAGE_QUERY_KEY = "command-code-usage";
var CC_RECENT_DAY_CACHE_MS = 10 * 6e4;
var CC_CLOSED_DAY_CACHE_MS = 6 * 60 * 6e4;
var CC_STALE_AFTER_MS = 15 * 6e4;

// src/integrations/ia/features/command-code-usage/hooks/useCommandCodeUsage.ts
import { useEffect as useEffect9 } from "react";
import { useMutation as useMutation3, useQuery as useQuery5, useQueryClient as useQueryClient5 } from "@tanstack/react-query";
import { toast as toast5 } from "sonner";
function useCommandCodeUsage(query) {
  return useQuery5({
    queryKey: [COMMAND_CODE_USAGE_QUERY_KEY, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/command-code/usage", { params: query })).data),
    enabled: query !== null,
    staleTime: 6e4,
    retry: false
  });
}
function useRefreshCommandCodeUsage(query) {
  const queryClient = useQueryClient5();
  return useMutation3({
    mutationFn: async () => unwrapApi((await integrationsApi().post("/command-code/usage/refresh", null, { params: query })).data),
    onSuccess: (dto) => queryClient.setQueryData([COMMAND_CODE_USAGE_QUERY_KEY, query], dto),
    onError: (error) => toast5.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar o consumo da assinatura Command Code"))
  });
}
function useCommandCodeUsageRealtime() {
  const queryClient = useQueryClient5();
  useEffect9(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const handler = () => void queryClient.invalidateQueries({ queryKey: [COMMAND_CODE_USAGE_QUERY_KEY] }, { cancelRefetch: false });
    channel.bind(COMMAND_CODE_USAGE_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(COMMAND_CODE_USAGE_UPDATED_EVENT, handler);
      releaseChannel(name3);
    };
  }, [queryClient]);
}

// src/integrations/ia/features/command-code-usage/logic.ts
var plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
function ccKeyLabel(scope, keyName) {
  if (!scope || scope.keys.length <= 1) {
    const name3 = scope?.keys[0]?.name ?? keyName;
    return name3 ? `Chave: ${name3}` : null;
  }
  const keys = `Chaves: ${scope.keys.length}`;
  return scope.accounts < scope.keys.length ? `${keys} (${plural(scope.accounts, "conta", "contas")})` : keys;
}

// src/integrations/ia/features/command-code-usage/components/CcCoverageNotes.tsx
import { jsxs as jsxs35 } from "react/jsx-runtime";
var days = (count) => count === 1 ? "1 dia" : `${count} dias`;
var names = (list) => list.length <= 1 ? list[0] ?? "" : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
function sharedKeyGroups(scope) {
  if (!scope) return [];
  const groups = /* @__PURE__ */ new Map();
  for (const key2 of scope.keys) groups.set(key2.account, [...groups.get(key2.account) ?? [], key2.name]);
  return [...groups.values()].filter((list) => list.length > 1);
}
function CcCoverageNotes({ chart, scope }) {
  const shared = sharedKeyGroups(scope);
  const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
  const missing = chart?.missingDays ?? 0;
  const partial = chart?.partialDays ?? 0;
  const incomplete = chart?.incompleteDays ?? 0;
  if (!missing && !partial && !incomplete && !shared.length && !cycleNote) return null;
  return /* @__PURE__ */ jsxs35("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [
    missing > 0 && /* @__PURE__ */ jsxs35("p", { "data-cc-note": "missing", children: [
      "Acumulado parcial: ",
      days(missing),
      " do ciclo sem dados da API da CLI, contados como 0."
    ] }),
    partial > 0 && /* @__PURE__ */ jsxs35("p", { "data-cc-note": "partial", children: [
      days(partial),
      " com consumo entre duas leituras: o uso desse dia contou 0 e entra no dia seguinte."
    ] }),
    incomplete > 0 && /* @__PURE__ */ jsxs35("p", { "data-cc-note": "incomplete", children: [
      days(incomplete),
      " sem dados de alguma conta: o uso dela nesses dias contou 0 na soma."
    ] }),
    shared.map((group) => /* @__PURE__ */ jsxs35("p", { "data-cc-note": "shared", children: [
      "As chaves ",
      names(group),
      " s\xE3o da mesma conta: contadas uma vez na soma."
    ] }, group.join("|"))),
    cycleNote && /* @__PURE__ */ jsxs35("p", { "data-cc-note": "cycle", children: [
      "As contas t\xEAm ciclos diferentes: o gr\xE1fico e a previs\xE3o seguem o ciclo da chave ",
      cycleNote,
      " (renova\xE7\xE3o mais pr\xF3xima)."
    ] })
  ] });
}

// src/integrations/ia/features/command-code-usage/components/CommandCodeSubscriptionCard.tsx
import { jsx as jsx41, jsxs as jsxs36 } from "react/jsx-runtime";
var SUBJECT = "Command Code";
function CcMoneyAside({ data }) {
  if (data.usageValueUsd === null && data.extraCreditsUsd === null) return null;
  return /* @__PURE__ */ jsxs36("div", { className: "space-y-0.5 pt-1 text-right text-[11px] text-muted-foreground", children: [
    data.usageValueUsd !== null && /* @__PURE__ */ jsxs36("p", { title: "Soma do custo das requisi\xE7\xF5es a pre\xE7o de API desde o in\xEDcio do ciclo (usage/summary). N\xE3o \xE9 o valor cobrado pela assinatura.", "data-cc-usage-value": true, children: [
      "Valor de uso no ciclo: ",
      formatUsageUsd(data.usageValueUsd),
      data.usageValuePartial && /* @__PURE__ */ jsx41("span", { children: " (parcial: alguma conta n\xE3o informou)" })
    ] }),
    data.extraCreditsUsd !== null && /* @__PURE__ */ jsxs36("p", { "data-cc-extra": true, children: [
      "Cr\xE9ditos extras: ",
      formatUsageUsd(data.extraCreditsUsd)
    ] })
  ] });
}
function CommandCodeSubscriptionCard({ query }) {
  const registry = useIntegrationsRegistry();
  const reduceMotion = useReducedMotion8();
  const usage = useCommandCodeUsage(query);
  useCommandCodeUsageRealtime();
  const refresh = useRefreshCommandCodeUsage(query);
  const now = useNow(3e4);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "request-error" : data?.state ?? "loading";
  const stale = data?.state === "ok" && isUsageStale(data.checkedAt, now, CC_STALE_AFTER_MS);
  const retry = () => refresh.mutate();
  const keyLabel = data ? ccKeyLabel(data.scope, data.keyName) : null;
  const failedKeys = data?.state === "ok" ? data.scope?.failed ?? [] : [];
  const renewalTitle = data?.cycle ? `Renova em ${formatUsageDateTime(data.cycle.endsAt)}${data.scope?.cyclesDiffer && data.scope.cycleKeyName ? ` \u2014 renova\xE7\xE3o mais pr\xF3xima entre as contas somadas (chave ${data.scope.cycleKeyName})` : ""}` : void 0;
  return /* @__PURE__ */ jsxs36(Card, { children: [
    /* @__PURE__ */ jsxs36(CardHeader, { children: [
      /* @__PURE__ */ jsxs36("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs36(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx41(Gauge, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Assinatura Command Code"
        ] }),
        /* @__PURE__ */ jsxs36("div", { className: "flex items-center gap-1.5", children: [
          stale && /* @__PURE__ */ jsx41(StaleBadge, { title: "A assinatura n\xE3o \xE9 lida h\xE1 mais de 15 min. Confira a rotina \u201Ccommand-code-usage-refresh\u201D em Integra\xE7\xF5es \u203A Crons." }),
          /* @__PURE__ */ jsx41(RefreshIconButton, { onClick: retry, busy: refresh.isPending || usage.isFetching, disabled: query === null || refresh.isPending, ariaLabel: "Atualizar consumo da assinatura Command Code" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs36("p", { className: "text-sm text-muted-foreground", children: [
        "Uso da conta inteira (CLI, outros clientes e o ",
        aiAppName(),
        "), lido da API da CLI do Command Code.",
        data?.planId && /* @__PURE__ */ jsxs36("span", { "data-cc-plan": true, children: [
          " Plano: ",
          data.planId,
          "."
        ] }),
        keyLabel && /* @__PURE__ */ jsxs36("span", { "data-cc-keys": true, title: data?.scope?.keys.map((key2) => key2.name).join(", "), children: [
          " ",
          keyLabel,
          "."
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx41(CardContent, { children: /* @__PURE__ */ jsx41(AnimatePresence6, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs36(motion15.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.15 }, children: [
      view === "invalid" && /* @__PURE__ */ jsx41(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim." }),
      view === "loading" && /* @__PURE__ */ jsx41(SubscriptionUsageSkeleton, {}),
      view === "request-error" && /* @__PURE__ */ jsx41(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar a assinatura", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
      view === "error" && /* @__PURE__ */ jsx41(ErrorState, { title: "N\xE3o foi poss\xEDvel ler a assinatura", description: data?.message ?? "Tente novamente.", onRetry: retry }),
      view === "unavailable" && /* @__PURE__ */ jsx41(PanelMessage, { icon: CircleOff, tone: "warning", title: "Assinatura n\xE3o leg\xEDvel", description: data?.message ?? void 0 }),
      view === "unconfigured" && /* @__PURE__ */ jsx41(PanelMessage, { icon: KeyRound3, title: "Nenhuma chave do Command Code em uso", description: data?.message ?? void 0, children: /* @__PURE__ */ jsx41(Button, { asChild: true, size: "sm", variant: "outline", className: "h-6 px-2 text-[11px]", children: /* @__PURE__ */ jsx41(Link2, { href: registry.path("ai_command_code"), children: "Cadastrar chave" }) }) }),
      view === "no-key" && /* @__PURE__ */ jsx41(EmptyState, { icon: KeyRound3, title: "Sem assinatura para este filtro", description: data?.message ?? void 0 }),
      view === "ok" && data && /* @__PURE__ */ jsxs36("div", { className: "space-y-5", children: [
        /* @__PURE__ */ jsx41(AnimatePresence6, { initial: false, children: failedKeys.length > 0 && /* @__PURE__ */ jsx41(motion15.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, children: /* @__PURE__ */ jsx41(PanelMessage, { icon: TriangleAlert, tone: "warning", title: "Cobertura parcial", description: `Fora da soma: ${failedKeys.map((key2) => `${key2.name} (${key2.message})`).join("; ")}` }) }, "partial") }),
        /* @__PURE__ */ jsx41(SubscriptionUsageHeader, { view: data, label: "Uso do Command Code", renewalTitle, aside: /* @__PURE__ */ jsx41(CcMoneyAside, { data }) }),
        data.meters.length > 0 && /* @__PURE__ */ jsx41(UsageWindows, { meters: data.meters, now, subject: SUBJECT }),
        data.chart ? /* @__PURE__ */ jsxs36("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx41(CycleUsageChart, { chart: data.chart, dailyAverage: data.forecast?.dailyAverage ?? null, subject: SUBJECT }),
          /* @__PURE__ */ jsx41(CcCoverageNotes, { chart: data.chart, scope: data.scope })
        ] }) : data.chartMessage && /* @__PURE__ */ jsx41(PanelMessage, { icon: TriangleAlert, tone: data.noWindows ? "muted" : "warning", title: data.noWindows ? "Sem janelas de uso" : "Gr\xE1fico indispon\xEDvel", description: data.chartMessage })
      ] })
    ] }, view) }) })
  ] });
}

// src/integrations/ia/features/ai/components/SubscriptionUsageTab.tsx
import { useMemo as useMemo9 } from "react";

// src/integrations/ia/features/ai/components/ProviderUsageCard.tsx
import { useMemo as useMemo8 } from "react";
import { AnimatePresence as AnimatePresence7, motion as motion16, useReducedMotion as useReducedMotion9 } from "framer-motion";
import { BarChart3 as BarChart32 } from "lucide-react";

// src/integrations/ia/features/ai/components/UsageFiltersBar.tsx
import { jsx as jsx42, jsxs as jsxs37 } from "react/jsx-runtime";
function UsageFiltersBar({ range, onRangeChange, keyFilter }) {
  return /* @__PURE__ */ jsxs37("div", { className: keyFilter ? USAGE_FILTERS_GRID : void 0, children: [
    /* @__PURE__ */ jsx42(FilterGroup, { label: "Per\xEDodo", children: /* @__PURE__ */ jsx42(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => onRangeChange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }),
    keyFilter && /* @__PURE__ */ jsx42(UsageKeySelect, { value: keyFilter.value, options: keyFilter.options, onChange: keyFilter.setValue })
  ] });
}

// src/integrations/ia/features/ai/hooks/useProviderUsage.ts
import { useEffect as useEffect10 } from "react";
import { useQuery as useQuery6, useQueryClient as useQueryClient6 } from "@tanstack/react-query";

// src/integrations/ia/ai/consumption-events.ts
var AI_CONSUMPTION_UPDATED_EVENT = "ai-consumption-updated";

// src/integrations/ia/features/ai/hooks/useProviderUsage.ts
function useProviderUsage(provider, query) {
  const queryClient = useQueryClient6();
  useEffect10(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const refresh = (payload) => {
      if (payload?.provider && payload.provider !== provider) return;
      void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY, "usage", provider] });
    };
    channel.bind(AI_CONSUMPTION_UPDATED_EVENT, refresh);
    channel.bind("pusher:subscription_succeeded", refresh);
    return () => {
      channel.unbind(AI_CONSUMPTION_UPDATED_EVENT, refresh);
      channel.unbind("pusher:subscription_succeeded", refresh);
      releaseChannel(name3);
    };
  }, [queryClient, provider]);
  return useQuery6({
    queryKey: [AI_QUERY_KEY, "usage", provider, query],
    queryFn: async () => unwrapApi((await integrationsApi().get(`/ai/providers/${provider}/usage`, { params: query })).data),
    enabled: query !== null
  });
}

// src/integrations/ia/features/ai/components/ProviderUsageCard.tsx
import { jsx as jsx43, jsxs as jsxs38 } from "react/jsx-runtime";
function ProviderUsageCard({ provider, title, description, firstColumnLabel, emptyTitle, showCost = true, showCoverage = false, keyFilter, hideFilters = false }) {
  const reducedMotion = useReducedMotion9();
  const { range, setRange, defaults } = useUsageRange();
  const usageKey = useUsageKeyFilter(keyFilter ?? null);
  const query = useMemo8(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  const usage = useProviderUsage(provider, query);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.rows.length ? "empty" : "data";
  const missing = data ? [
    data.missingInputRequests > 0 ? `${data.missingInputRequests.toLocaleString("pt-BR")} sem tokens de entrada` : null,
    data.missingOutputRequests > 0 ? `${data.missingOutputRequests.toLocaleString("pt-BR")} sem tokens de sa\xEDda` : null,
    data.missingTokenRequests > 0 ? `${data.missingTokenRequests.toLocaleString("pt-BR")} sem tokens totais` : null,
    showCost && data.missingCostRequests > 0 ? `${data.missingCostRequests.toLocaleString("pt-BR")} sem custo` : null
  ].filter((part) => part !== null) : [];
  const missingText = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing[missing.length - 1]}` : missing[0];
  return /* @__PURE__ */ jsxs38(Card, { children: [
    /* @__PURE__ */ jsxs38(CardHeader, { children: [
      /* @__PURE__ */ jsxs38("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs38(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx43(BarChart32, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          title
        ] }),
        /* @__PURE__ */ jsx43(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })
      ] }),
      /* @__PURE__ */ jsx43("p", { className: "text-sm text-muted-foreground", children: description })
    ] }),
    /* @__PURE__ */ jsxs38(CardContent, { className: "space-y-4", children: [
      !hideFilters && /* @__PURE__ */ jsx43(UsageFiltersBar, { range, onRangeChange: setRange, keyFilter: keyFilter ? usageKey : null }),
      /* @__PURE__ */ jsx43(AnimatePresence7, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs38(motion16.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [
        view === "invalid" && /* @__PURE__ */ jsx43(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim.", onRetry: () => setRange(defaults) }),
        view === "loading" && /* @__PURE__ */ jsxs38("div", { className: "space-y-2", role: "status", "aria-label": "Carregando consumo", children: [
          /* @__PURE__ */ jsx43(Skeleton, { className: "h-10 w-full" }),
          /* @__PURE__ */ jsx43(Skeleton, { className: "h-10 w-full" }),
          /* @__PURE__ */ jsx43(Skeleton, { className: "h-10 w-full" })
        ] }),
        view === "error" && /* @__PURE__ */ jsx43(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
        view === "empty" && /* @__PURE__ */ jsx43(EmptyState, { icon: BarChart32, title: emptyTitle, description: keyFilter ? "Selecione outro per\xEDodo ou outra chave para consultar o consumo." : "Selecione outro per\xEDodo para consultar o consumo.", actionLabel: "\xDAltimo m\xEAs", onAction: () => setRange(defaults) }),
        view === "data" && data && /* @__PURE__ */ jsxs38("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx43(UsageBreakdownTable, { firstColumnLabel, rows: data.rows, total: data.total, showCost }),
          missing.length > 0 && /* @__PURE__ */ jsxs38("p", { role: "note", className: "text-xs text-muted-foreground", children: [
            "Totais parciais: ",
            missingText,
            ". M\xE9tricas desconhecidas n\xE3o s\xE3o consideradas zero."
          ] }),
          showCoverage && data.coverageFrom && /* @__PURE__ */ jsxs38("p", { className: "text-xs text-muted-foreground", children: [
            "Medi\xE7\xE3o iniciada em ",
            formatLogTimestamp(data.coverageFrom).slice(0, 16),
            "."
          ] })
        ] })
      ] }, view) })
    ] })
  ] });
}

// src/integrations/ia/features/ai/components/SubscriptionUsageTab.tsx
import { jsx as jsx44, jsxs as jsxs39 } from "react/jsx-runtime";
function SubscriptionUsageTab({
  provider,
  renderSubscription,
  usageTitle,
  usageDescription,
  usageEmptyTitle
}) {
  const { range, setRange } = useUsageRange();
  const usageKey = useUsageKeyFilter(provider);
  const query = useMemo9(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  return /* @__PURE__ */ jsxs39("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx44(UsageFiltersBar, { range, onRangeChange: setRange, keyFilter: usageKey }),
    renderSubscription(query),
    /* @__PURE__ */ jsx44(
      ProviderUsageCard,
      {
        provider,
        title: usageTitle,
        description: usageDescription,
        firstColumnLabel: "Recurso",
        emptyTitle: usageEmptyTitle,
        showCost: usageProviderReportsCost(provider),
        showCoverage: true,
        keyFilter: provider,
        hideFilters: true
      }
    )
  ] });
}

// src/integrations/ia/features/ai/components/CommandCodeUsageTab.tsx
import { jsx as jsx45 } from "react/jsx-runtime";
function CommandCodeUsageTab() {
  return /* @__PURE__ */ jsx45(
    SubscriptionUsageTab,
    {
      provider: "command-code",
      renderSubscription: (query) => /* @__PURE__ */ jsx45(CommandCodeSubscriptionCard, { query }),
      usageTitle: `Consumo do Command Code pelo ${aiAppName()}`,
      usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O Command Code n\xE3o informa custo por requisi\xE7\xE3o: a tela mostra apenas tokens. O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
      usageEmptyTitle: "Nenhum uso do Command Code neste per\xEDodo"
    }
  );
}

// src/integrations/ia/features/opencode-quota/components/go/OpencodeGoSubscriptionCard.tsx
import Link3 from "next/link.js";
import { AnimatePresence as AnimatePresence8, motion as motion17, useReducedMotion as useReducedMotion10 } from "framer-motion";
import { Gauge as Gauge2, KeyRound as KeyRound4, TriangleAlert as TriangleAlert2 } from "lucide-react";

// src/integrations/ia/features/opencode-quota/go-constants.ts
var OPENCODE_GO_USAGE_UPDATED_EVENT = "opencode-go-usage-updated";
var OPENCODE_GO_USAGE_QUERY_KEY = "opencode-go-usage";
var GO_RECENT_DAY_CACHE_MS = 10 * 6e4;
var GO_CLOSED_DAY_CACHE_MS = 6 * 60 * 6e4;
var GO_STALE_AFTER_MS = 15 * 6e4;

// src/integrations/ia/features/opencode-quota/go-logic.ts
var plural2 = (count, one, many) => `${count} ${count === 1 ? one : many}`;
function goKeyLabel(scope, keyName) {
  if (!scope || scope.keys.length <= 1) {
    const name3 = scope?.keys[0]?.name ?? keyName;
    return name3 ? `Chave: ${name3}` : null;
  }
  const keys = `Chaves: ${scope.keys.length}`;
  return scope.subscriptions < scope.keys.length ? `${keys} (${plural2(scope.subscriptions, "assinatura", "assinaturas")})` : keys;
}
function goSharedKeyGroups(scope) {
  if (!scope) return [];
  const groups = /* @__PURE__ */ new Map();
  for (const key2 of scope.keys) groups.set(key2.subscription, [...groups.get(key2.subscription) ?? [], key2.name]);
  return [...groups.values()].filter((names3) => names3.length > 1);
}

// src/integrations/ia/features/opencode-quota/hooks/useOpencodeGoUsage.ts
import { useEffect as useEffect11 } from "react";
import { useMutation as useMutation4, useQuery as useQuery7, useQueryClient as useQueryClient7 } from "@tanstack/react-query";
import { toast as toast6 } from "sonner";
function useOpencodeGoUsage(query) {
  return useQuery7({
    queryKey: [OPENCODE_GO_USAGE_QUERY_KEY, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/opencode/quota/go", { params: query })).data),
    enabled: query !== null,
    staleTime: 6e4,
    retry: false
  });
}
function useRefreshOpencodeGoUsage(query) {
  const queryClient = useQueryClient7();
  return useMutation4({
    mutationFn: async () => unwrapApi((await integrationsApi().post("/opencode/quota/go/refresh", null, { params: query })).data),
    onSuccess: (dto) => queryClient.setQueryData([OPENCODE_GO_USAGE_QUERY_KEY, query], dto),
    onError: (error) => toast6.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar o consumo da assinatura OpenCode Go"))
  });
}
function useOpencodeGoUsageRealtime() {
  const queryClient = useQueryClient7();
  useEffect11(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const handler = () => void queryClient.invalidateQueries({ queryKey: [OPENCODE_GO_USAGE_QUERY_KEY] }, { cancelRefetch: false });
    channel.bind(OPENCODE_GO_USAGE_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(OPENCODE_GO_USAGE_UPDATED_EVENT, handler);
      releaseChannel(name3);
    };
  }, [queryClient]);
}

// src/integrations/ia/features/opencode-quota/components/go/GoCoverageNotes.tsx
import { jsxs as jsxs40 } from "react/jsx-runtime";
var days2 = (count) => count === 1 ? "1 dia" : `${count} dias`;
var names2 = (list) => list.length <= 1 ? list[0] ?? "" : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
function GoCoverageNotes({ chart, scope = null }) {
  const shared = goSharedKeyGroups(scope);
  const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
  if (!chart.missingDays && !chart.partialDays && !chart.incompleteDays && !shared.length && !cycleNote) return null;
  return /* @__PURE__ */ jsxs40("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [
    chart.missingDays > 0 && /* @__PURE__ */ jsxs40("p", { "data-go-note": "missing", children: [
      "Acumulado parcial: ",
      days2(chart.missingDays),
      " do ciclo sem dados, contados como 0 (o Console guarda o hist\xF3rico desde",
      " ",
      formatUsageFullDate(Date.parse(`${chart.historyFrom}T12:00:00.000Z`)),
      ")."
    ] }),
    chart.partialDays > 0 && /* @__PURE__ */ jsxs40("p", { "data-go-note": "partial", children: [
      days2(chart.partialDays),
      " com uso de modelo sem cota no cat\xE1logo do Go: esse custo ficou fora da soma."
    ] }),
    chart.incompleteDays > 0 && /* @__PURE__ */ jsxs40("p", { "data-go-note": "incomplete", children: [
      days2(chart.incompleteDays),
      " sem dados de alguma assinatura: o uso dela nesses dias contou 0 na soma."
    ] }),
    shared.map((group) => /* @__PURE__ */ jsxs40("p", { "data-go-note": "shared", children: [
      "As chaves ",
      names2(group),
      " leem a mesma assinatura: contadas uma vez na soma."
    ] }, group.join("|"))),
    cycleNote && /* @__PURE__ */ jsxs40("p", { "data-go-note": "cycle", children: [
      "As assinaturas t\xEAm ciclos diferentes: o gr\xE1fico e a previs\xE3o seguem o ciclo da chave ",
      cycleNote,
      " (renova\xE7\xE3o mais pr\xF3xima)."
    ] })
  ] });
}

// src/integrations/ia/features/opencode-quota/components/go/GoUsageHeader.tsx
import { jsx as jsx46, jsxs as jsxs41 } from "react/jsx-runtime";
function goRenewalTitle(data) {
  if (!data.cycle) return void 0;
  const base2 = `Renova em ${formatUsageDateTime(data.cycle.endsAt)}`;
  return data.scope?.cyclesDiffer && data.scope.cycleKeyName ? `${base2} \u2014 renova\xE7\xE3o mais pr\xF3xima entre as assinaturas somadas (chave ${data.scope.cycleKeyName})` : base2;
}
function GoUsageHeader({ data }) {
  return /* @__PURE__ */ jsx46(
    SubscriptionUsageHeader,
    {
      view: data,
      label: "Uso do Go",
      renewalTitle: goRenewalTitle(data),
      aside: data.realCostUsd !== null && /* @__PURE__ */ jsxs41("p", { className: "pt-1 text-[11px] text-muted-foreground", title: "Soma do custo real por dia (usage/cost-by-day) desde o in\xEDcio do ciclo. N\xE3o \xE9 o medidor da assinatura, que normaliza o custo pela cota de cada modelo.", children: [
        "Gasto real no ciclo: ",
        formatUsageUsd(data.realCostUsd),
        data.realCostPartial && /* @__PURE__ */ jsx46("span", { "data-go-cost-partial": true, children: " (parcial: o gasto de alguma assinatura n\xE3o p\xF4de ser lido)" })
      ] })
    }
  );
}

// src/integrations/ia/features/opencode-quota/components/go/OpencodeGoSubscriptionCard.tsx
import { Fragment as Fragment7, jsx as jsx47, jsxs as jsxs42 } from "react/jsx-runtime";
function OpencodeGoSubscriptionCard({ query }) {
  const registry = useIntegrationsRegistry();
  const reduceMotion = useReducedMotion10();
  const usage = useOpencodeGoUsage(query);
  useOpencodeGoUsageRealtime();
  const refresh = useRefreshOpencodeGoUsage(query);
  const now = useNow(3e4);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "request-error" : data?.state ?? "loading";
  const stale = data?.state === "ok" && isUsageStale(data.checkedAt, now, GO_STALE_AFTER_MS);
  const retry = () => refresh.mutate();
  const keyLabel = data ? goKeyLabel(data.scope, data.keyName) : null;
  const failedKeys = data?.state === "ok" ? data.scope?.failed ?? [] : [];
  return /* @__PURE__ */ jsxs42(Card, { children: [
    /* @__PURE__ */ jsxs42(CardHeader, { children: [
      /* @__PURE__ */ jsxs42("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs42(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx47(Gauge2, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Assinatura OpenCode Go"
        ] }),
        /* @__PURE__ */ jsxs42("div", { className: "flex items-center gap-1.5", children: [
          stale && /* @__PURE__ */ jsx47(StaleBadge, { title: "A assinatura n\xE3o \xE9 lida h\xE1 mais de 15 min. Confira a rotina \u201Copencode-go-usage-refresh\u201D em Integra\xE7\xF5es \u203A Crons." }),
          /* @__PURE__ */ jsx47(RefreshIconButton, { onClick: retry, busy: refresh.isPending || usage.isFetching, disabled: query === null || refresh.isPending, ariaLabel: "Atualizar consumo da assinatura OpenCode Go" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs42("p", { className: "text-sm text-muted-foreground", children: [
        "Uso da assinatura inteira, lido do Console do OpenCode Go: inclui outros clientes (OpenCode no host ou no desktop), n\xE3o s\xF3 o ",
        aiAppName(),
        ".",
        keyLabel && /* @__PURE__ */ jsxs42(Fragment7, { children: [
          " ",
          /* @__PURE__ */ jsxs42("span", { "data-go-keys": true, title: data?.scope?.keys.map((key2) => key2.name).join(", "), children: [
            keyLabel,
            "."
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx47(CardContent, { children: /* @__PURE__ */ jsx47(AnimatePresence8, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs42(motion17.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.15 }, children: [
      view === "invalid" && /* @__PURE__ */ jsx47(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim." }),
      view === "loading" && /* @__PURE__ */ jsx47(SubscriptionUsageSkeleton, {}),
      view === "request-error" && /* @__PURE__ */ jsx47(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar a assinatura", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
      view === "error" && /* @__PURE__ */ jsx47(ErrorState, { title: "N\xE3o foi poss\xEDvel ler a assinatura", description: data?.message ?? "Tente novamente.", onRetry: retry }),
      view === "unconfigured" && /* @__PURE__ */ jsx47(PanelMessage, { icon: KeyRound4, title: "Nenhuma chave do OpenCode Go em uso", description: data?.message ?? void 0, children: /* @__PURE__ */ jsx47(Button, { asChild: true, size: "sm", variant: "outline", className: "h-6 px-2 text-[11px]", children: /* @__PURE__ */ jsx47(Link3, { href: registry.path("ai_opencode_go"), children: "Cadastrar chave" }) }) }),
      view === "no-key" && /* @__PURE__ */ jsx47(EmptyState, { icon: KeyRound4, title: "Sem assinatura para este filtro", description: data?.message ?? void 0 }),
      view === "ok" && data && /* @__PURE__ */ jsxs42("div", { className: "space-y-5", children: [
        /* @__PURE__ */ jsx47(AnimatePresence8, { initial: false, children: failedKeys.length > 0 && /* @__PURE__ */ jsx47(motion17.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, children: /* @__PURE__ */ jsx47(
          PanelMessage,
          {
            icon: TriangleAlert2,
            tone: "warning",
            title: "Cobertura parcial",
            description: `Fora da soma: ${failedKeys.map((key2) => `${key2.name} (${key2.message})`).join("; ")}`
          }
        ) }, "partial") }),
        /* @__PURE__ */ jsx47(GoUsageHeader, { data }),
        /* @__PURE__ */ jsx47(UsageWindows, { meters: data.meters, now, subject: "OpenCode Go" }),
        data.chart ? /* @__PURE__ */ jsxs42("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx47(CycleUsageChart, { chart: data.chart, dailyAverage: data.forecast?.dailyAverage ?? null, subject: "OpenCode Go" }),
          /* @__PURE__ */ jsx47(GoCoverageNotes, { chart: data.chart, scope: data.scope })
        ] }) : data.chartMessage && /* @__PURE__ */ jsx47(PanelMessage, { icon: TriangleAlert2, tone: "warning", title: "Gr\xE1fico indispon\xEDvel", description: data.chartMessage })
      ] })
    ] }, view) }) })
  ] });
}

// src/integrations/ia/features/ai/components/OpencodeGoUsageTab.tsx
import { jsx as jsx48 } from "react/jsx-runtime";
function OpencodeGoUsageTab() {
  return /* @__PURE__ */ jsx48(
    SubscriptionUsageTab,
    {
      provider: "opencode-go",
      renderSubscription: (query) => /* @__PURE__ */ jsx48(OpencodeGoSubscriptionCard, { query }),
      usageTitle: `Consumo do OpenCode Go pelo ${aiAppName()}`,
      usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O custo \xE9 o informado pelo Go em cada resposta: o que saiu da cota da assinatura mais o cobrado como Extra Usage. O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
      usageEmptyTitle: "Nenhum uso do OpenCode Go neste per\xEDodo"
    }
  );
}

// src/integrations/ia/features/ai/components/OpencodeUsageCard.tsx
import { jsx as jsx49 } from "react/jsx-runtime";
function OpencodeUsageCard() {
  return /* @__PURE__ */ jsx49(
    ProviderUsageCard,
    {
      provider: "opencode",
      title: "Consumo do OpenCode",
      description: `Uso originado pelo ${aiAppName()}, separado por origem (features de IA, refinamentos e mesas de desenvolvimento). A medi\xE7\xE3o come\xE7ou com este painel: o consumo anterior n\xE3o \xE9 somado.`,
      firstColumnLabel: "Origem",
      emptyTitle: "Nenhum uso do OpenCode neste per\xEDodo",
      showCoverage: true
    }
  );
}

// src/integrations/ia/features/ai/components/custom/CustomProviderCard.tsx
import { useState as useState12 } from "react";
import { useRouter } from "next/navigation.js";
import { Loader2 as Loader26, Pencil as Pencil2, Plug, Trash2 as Trash23 } from "lucide-react";
import { jsx as jsx50, jsxs as jsxs43 } from "react/jsx-runtime";
function CustomProviderCard({ providerId }) {
  const registry = useIntegrationsRegistry();
  const router = useRouter();
  const { data, isLoading } = useAiCustomProviders();
  const provider = data?.find((item) => item.providerId === providerId) ?? null;
  const remove = useDeleteAiCustomProvider(provider?.slug ?? "");
  const [editing, setEditing] = useState12(false);
  const [confirming, setConfirming] = useState12(false);
  if (isLoading) return /* @__PURE__ */ jsx50(Skeleton, { className: "h-32 w-full", "data-slot": "custom-provider-skeleton" });
  if (!provider) return null;
  return /* @__PURE__ */ jsxs43(Card, { "data-slot": "custom-provider-card", children: [
    /* @__PURE__ */ jsxs43(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs43("div", { className: "min-w-0 space-y-1.5", children: [
        /* @__PURE__ */ jsxs43(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx50(Plug, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Provedor customizado"
        ] }),
        /* @__PURE__ */ jsxs43(CardDescription, { className: "break-all", children: [
          "OpenAI compatible em ",
          provider.baseUrl
        ] })
      ] }),
      /* @__PURE__ */ jsxs43("div", { className: "flex shrink-0 gap-2", children: [
        /* @__PURE__ */ jsxs43(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => setEditing(true), children: [
          /* @__PURE__ */ jsx50(Pencil2, { className: "h-4 w-4", "aria-hidden": true }),
          "Editar"
        ] }),
        /* @__PURE__ */ jsxs43(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent text-destructive", onClick: () => setConfirming(true), children: [
          /* @__PURE__ */ jsx50(Trash23, { className: "h-4 w-4", "aria-hidden": true }),
          "Excluir"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx50(CardContent, { className: "text-sm text-muted-foreground", children: provider.manualModels.length === 0 ? "Nenhum modelo cadastrado \xE0 m\xE3o: a lista vem de /models." : `${provider.manualModels.length} modelo(s) cadastrado(s) \xE0 m\xE3o: ${provider.manualModels.map((model) => model.label || model.id).join(", ")}` }),
    /* @__PURE__ */ jsx50(CustomProviderDialog, { target: provider, open: editing, onOpenChange: setEditing }),
    /* @__PURE__ */ jsx50(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs43(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs43(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsxs43(AlertDialogTitle, { children: [
          "Excluir \u201C",
          provider.name,
          "\u201D?"
        ] }),
        /* @__PURE__ */ jsx50(AlertDialogDescription, { children: "O cadastro, a configura\xE7\xE3o e as chaves de API deste provedor s\xE3o apagados. O hist\xF3rico de consumo continua no painel. Features e agentes que usam este provedor deixam de gerar at\xE9 voc\xEA escolher outro." })
      ] }),
      /* @__PURE__ */ jsxs43(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx50(AlertDialogCancel, { disabled: remove.isPending, children: "Cancelar" }),
        /* @__PURE__ */ jsxs43(
          AlertDialogAction,
          {
            disabled: remove.isPending,
            onClick: (event) => {
              event.preventDefault();
              void remove.mutateAsync().then(() => {
                setConfirming(false);
                router.push(registry.path("ai"));
              }, () => void 0);
            },
            children: [
              remove.isPending && /* @__PURE__ */ jsx50(Loader26, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
              "Excluir"
            ]
          }
        )
      ] })
    ] }) })
  ] });
}

// src/integrations/ia/features/ai/components/AiProviderEditorForm.tsx
import { Fragment as Fragment8, jsx as jsx51, jsxs as jsxs44 } from "react/jsx-runtime";
var CONFIG_TAB = { id: "configuracao", label: "Configura\xE7\xE3o", icon: Settings2 };
var MODELS_TAB = { id: "modelos", label: "Modelos", icon: Cpu2 };
var USAGE_TAB = { id: "consumo", label: "Consumo", icon: BarChart33 };
function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, providerTabs = {} }) {
  const provider = aiProviderOfIntegration(def.id);
  const extras = useMemo10(() => provider && !isCustomAiProviderId(provider.id) ? providerTabs[provider.id] ?? [] : [], [provider, providerTabs]);
  const tabs = useMemo10(() => {
    if (!provider) return [CONFIG_TAB];
    const before = extras.filter((tab2) => tab2.position === "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
    const after = extras.filter((tab2) => tab2.position !== "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
    return [CONFIG_TAB, ...before, MODELS_TAB, ...after, USAGE_TAB];
  }, [provider, extras]);
  const allowed = useMemo10(() => tabs.map((tab2) => tab2.id), [tabs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(allowed, "configuracao", dirty, onUndo);
  const setPublic = (key2, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key2]: value } }));
  const secretFields = def.secretFields.filter((field) => !isCardManagedField(field) && !field.keyRing);
  const keyRingProvider = provider && isAiApiKeyProviderId(provider.id) ? provider.id : null;
  const regularFields = def.publicFields.filter((field) => !field.group);
  return /* @__PURE__ */ jsxs44(
    motion18.form,
    {
      initial: { opacity: 0, x: -24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "flex min-w-0 flex-col gap-6",
      onSubmit: (event) => {
        event.preventDefault();
        if (tab === "configuracao" && dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx51(DetailHeader, { def, data, hasAnySecret: def.secretFields.length > 0 }),
        /* @__PURE__ */ jsxs44(IntegrationTabs, { tabs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es do provedor de IA", children: [
          tab === "configuracao" && /* @__PURE__ */ jsxs44(Fragment8, { children: [
            /* @__PURE__ */ jsx51(GeneralCard, { draft, setDraft }),
            provider && isCustomAiProviderId(provider.id) && /* @__PURE__ */ jsx51(CustomProviderCard, { providerId: provider.id }),
            keyRingProvider && provider && /* @__PURE__ */ jsx51(ApiKeysCard, { provider: keyRingProvider, providerName: provider.name }),
            secretFields.length > 0 && /* @__PURE__ */ jsx51(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
            regularFields.length > 0 && /* @__PURE__ */ jsx51(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
            /* @__PURE__ */ jsx51(DetailActions, { dirty, pending, onUndo })
          ] }),
          tab === "modelos" && provider && /* @__PURE__ */ jsx51(AiModelsCard, { provider: provider.id, dirty }),
          extras.map(({ id, component: Extra }) => tab === id ? /* @__PURE__ */ jsx51(Extra, { dirty }, id) : null),
          tab === "consumo" && provider?.id === "jev" && /* @__PURE__ */ jsx51(JevUsageCard, {}),
          tab === "consumo" && provider?.id === "opencode" && /* @__PURE__ */ jsx51(OpencodeUsageCard, {}),
          tab === "consumo" && provider?.id === "opencode-go" && /* @__PURE__ */ jsx51(OpencodeGoUsageTab, {}),
          tab === "consumo" && provider?.id === "command-code" && /* @__PURE__ */ jsx51(CommandCodeUsageTab, {}),
          tab === "consumo" && provider && isUsageProviderId(provider.id) && provider.id !== "opencode-go" && provider.id !== "command-code" && /* @__PURE__ */ jsx51(
            ProviderUsageCard,
            {
              provider: provider.id,
              title: `Consumo do ${provider.name}`,
              description: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). ${usageProviderReportsCost(provider.id) ? "O custo \xE9 o informado pelo provedor em cada resposta." : "Este provedor n\xE3o informa custo por requisi\xE7\xE3o: a tela mostra apenas tokens."} O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
              firstColumnLabel: "Recurso",
              emptyTitle: `Nenhum uso do ${provider.name} neste per\xEDodo`,
              showCost: usageProviderReportsCost(provider.id),
              showCoverage: true,
              keyFilter: keyRingProvider ?? void 0
            }
          )
        ] })
      ]
    },
    "form"
  );
}

// src/integrations/ia/index.ts
var AI_HUB_ID = "ai";

// src/react/ui/field-trigger.tsx
import { forwardRef as forwardRef2 } from "react";
import { ChevronDown } from "lucide-react";
import { jsx as jsx52, jsxs as jsxs45 } from "react/jsx-runtime";
var FieldTrigger = forwardRef2(function FieldTrigger2({ placeholder, value, invalid, className, ...props }, ref) {
  return /* @__PURE__ */ jsxs45(
    "button",
    {
      ref,
      type: "button",
      "data-invalid": invalid || void 0,
      className: cn(
        "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 data-[invalid=true]:border-destructive",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsx52("span", { className: "min-w-0 flex-1 truncate", children: value ?? /* @__PURE__ */ jsx52("span", { className: "text-muted-foreground", children: placeholder }) }),
        /* @__PURE__ */ jsx52(ChevronDown, { className: "h-4 w-4 shrink-0 text-muted-foreground opacity-60", "aria-hidden": true })
      ]
    }
  );
});

// src/react/ui/search-picker.tsx
import { useId as useId3, useMemo as useMemo11, useState as useState13 } from "react";
import Fuse2 from "fuse.js";
import { AnimatePresence as AnimatePresence9, motion as motion19 } from "framer-motion";
import { Check as Check2, Loader2 as Loader27, Search as Search2 } from "lucide-react";
import { jsx as jsx53, jsxs as jsxs46 } from "react/jsx-runtime";
var MAX_VISIBLE = 100;
function pinItemsFirst(items, isPinned) {
  const pinned = [];
  const rest = [];
  for (const item of items) (isPinned(item) ? pinned : rest).push(item);
  return [...pinned, ...rest];
}
function withAncestors(ordered, found, getKey, getParentKey) {
  const byKey = new Map(ordered.map((item) => [getKey(item), item]));
  const keep = /* @__PURE__ */ new Set();
  for (const item of found) {
    let key2 = getKey(item);
    while (key2 && !keep.has(key2)) {
      keep.add(key2);
      const node = byKey.get(key2);
      key2 = node ? getParentKey(node) : null;
    }
  }
  return ordered.filter((item) => keep.has(getKey(item)));
}
function SearchPicker({
  trigger,
  items,
  getKey,
  renderItem,
  onPick,
  searchKeys,
  filterItems,
  orderItems,
  pinFirst,
  renderItemAction,
  onSearchChange,
  onOpenChange,
  onCloseAutoFocus,
  disabledReason,
  loading,
  fetching,
  disabled,
  placeholder = "Buscar...",
  searchLabel,
  listLabel,
  emptyText,
  emptySearchText,
  loadingText = "Carregando\u2026",
  align = "start",
  matchTriggerWidth,
  footer,
  contentClassName,
  selectedKeys,
  closeOnPick = true,
  getParentKey,
  getDepth
}) {
  const listId = useId3();
  const [open, setOpen] = useState13(false);
  const [term, setTerm] = useState13("");
  const [active, setActive] = useState13(-1);
  const ordered = useMemo11(() => orderItems ? orderItems(items) : items, [items, orderItems]);
  const fuse = useMemo11(() => searchKeys ? new Fuse2([...ordered], { keys: searchKeys, threshold: 0.35, ignoreLocation: true }) : null, [ordered, searchKeys]);
  const query = term.trim();
  const visible = useMemo11(() => {
    const found = filterItems ? filterItems(ordered, query) : fuse && query ? fuse.search(query).map((result) => result.item) : [...ordered];
    const shaped = getParentKey && query ? withAncestors(ordered, found, getKey, getParentKey) : found;
    return (pinFirst ? pinItemsFirst(shaped, pinFirst) : shaped).slice(0, MAX_VISIBLE);
  }, [filterItems, fuse, ordered, query, pinFirst, getParentKey, getKey]);
  const selectedSet = useMemo11(() => selectedKeys ? new Set(selectedKeys) : null, [selectedKeys]);
  const changeTerm = (next) => {
    setTerm(next);
    setActive(-1);
    onSearchChange?.(next);
  };
  const changeOpen = (next) => {
    setOpen(next);
    setActive(-1);
    if (!next) changeTerm("");
    onOpenChange?.(next);
  };
  const pick = (item) => {
    if (disabledReason?.(item)) return;
    onPick(item);
    if (closeOnPick) changeOpen(false);
  };
  const onKeyDown = (event) => {
    if (event.nativeEvent.isComposing || loading || fetching || disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (visible.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + visible.length) % visible.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const available = visible.filter((item2) => !disabledReason?.(item2));
      const item = visible[active] ?? (query || available.length === 1 ? available[0] : void 0);
      if (item) pick(item);
    }
  };
  const optionDomId = (index) => `${listId}-opt-${index}`;
  return /* @__PURE__ */ jsxs46(Popover, { open, onOpenChange: changeOpen, children: [
    /* @__PURE__ */ jsx53(PopoverTrigger, { asChild: true, disabled, children: trigger }),
    /* @__PURE__ */ jsxs46(PopoverContent, { align, onCloseAutoFocus, className: cn("p-0", matchTriggerWidth ? "w-[var(--radix-popover-trigger-width)] min-w-[min(420px,calc(100vw-2rem))]" : "w-[min(420px,calc(100vw-2rem))]", contentClassName), children: [
      /* @__PURE__ */ jsxs46("div", { className: "flex items-center gap-2 border-b px-3", children: [
        /* @__PURE__ */ jsx53(Search2, { className: "h-4 w-4 text-muted-foreground", "aria-hidden": true }),
        /* @__PURE__ */ jsx53(
          Input,
          {
            value: term,
            onChange: (event) => changeTerm(event.target.value),
            onKeyDown,
            placeholder,
            className: "border-0 px-0 shadow-none focus-visible:ring-0",
            "aria-label": searchLabel,
            "aria-controls": listId,
            "aria-activedescendant": active >= 0 ? optionDomId(active) : void 0,
            autoFocus: true
          }
        ),
        fetching && /* @__PURE__ */ jsx53(Loader27, { className: "h-4 w-4 animate-spin text-muted-foreground", "aria-hidden": true })
      ] }),
      /* @__PURE__ */ jsxs46("ul", { id: listId, className: "max-h-72 overflow-y-auto p-1", role: "listbox", "aria-label": listLabel, children: [
        /* @__PURE__ */ jsx53(AnimatePresence9, { initial: false, children: visible.map((item, index) => {
          const reason = disabledReason?.(item) || void 0;
          const action = renderItemAction?.(item);
          const checked = selectedSet ? selectedSet.has(getKey(item)) : void 0;
          const depth = getDepth ? getDepth(item) : 0;
          const option = /* @__PURE__ */ jsxs46(
            "button",
            {
              type: "button",
              id: optionDomId(index),
              role: "option",
              "aria-selected": index === active,
              "aria-checked": checked,
              "data-depth": getDepth ? depth : void 0,
              "aria-disabled": reason ? true : void 0,
              disabled: Boolean(reason),
              title: reason,
              onMouseEnter: action ? void 0 : () => setActive(index),
              onClick: () => pick(item),
              className: cn(
                "flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted",
                index === active && "bg-muted",
                reason && "cursor-not-allowed opacity-50 hover:bg-transparent",
                action && "pr-10"
              ),
              style: depth ? { paddingLeft: `${0.5 + depth * 1}rem` } : void 0,
              children: [
                selectedSet && /* @__PURE__ */ jsx53("span", { className: cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary/60", checked && "bg-primary text-primary-foreground"), "aria-hidden": true, children: checked && /* @__PURE__ */ jsx53(Check2, { className: "h-3 w-3" }) }),
                renderItem(item, { searching: Boolean(query), selected: Boolean(checked) })
              ]
            }
          );
          return /* @__PURE__ */ jsxs46(
            motion19.li,
            {
              layout: "position",
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
              transition: { duration: 0.12 },
              className: action ? "relative" : void 0,
              onMouseEnter: action ? () => setActive(index) : void 0,
              children: [
                option,
                action && /* @__PURE__ */ jsx53("div", { className: "absolute top-1/2 right-1 -translate-y-1/2", children: action })
              ]
            },
            getKey(item)
          );
        }) }),
        !loading && visible.length === 0 && /* @__PURE__ */ jsx53("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: query ? emptySearchText : emptyText }),
        loading && /* @__PURE__ */ jsx53("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: loadingText })
      ] }),
      footer && /* @__PURE__ */ jsx53("div", { className: "border-t p-1", children: footer })
    ] })
  ] });
}

// src/integrations/ia/features/ai/components/model-picker/useModelFavoritePicker.tsx
import { useCallback as useCallback4, useMemo as useMemo12 } from "react";

// src/integrations/ia/features/ai/hooks/useAiModelFavorites.ts
import { useCallback as useCallback3, useEffect as useEffect12 } from "react";
import { useMutation as useMutation5, useQuery as useQuery8, useQueryClient as useQueryClient8 } from "@tanstack/react-query";
import { toast as toast7 } from "sonner";

// src/integrations/ia/features/ai/model-favorites/constants.ts
var AI_MODEL_FAVORITES_UPDATED_EVENT = "ai-model-favorites-updated";
var AI_MODEL_FAVORITES_QUERY_KEY = ["ai-model-favorites"];
var MODEL_FAVORITE_PROVIDERS = [...AI_PROVIDER_IDS, "local"];

// src/integrations/ia/features/ai/hooks/useAiModelFavorites.ts
var EMPTY = [];
var MUTATION_KEY = ["ai-model-favorites", "toggle"];
function useAiModelFavoritesRealtime() {
  const queryClient = useQueryClient8();
  useEffect12(() => {
    if (!isRealtimeAvailable()) return;
    const name3 = appChannel();
    const channel = acquireChannel(name3);
    const handler = () => void queryClient.invalidateQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
    channel.bind(AI_MODEL_FAVORITES_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(AI_MODEL_FAVORITES_UPDATED_EVENT, handler);
      releaseChannel(name3);
    };
  }, [queryClient]);
}
var sameFavorite = (a, b) => a.provider === b.provider && a.model === b.model;
function useAiModelFavorites() {
  const queryClient = useQueryClient8();
  const query = useQuery8({
    queryKey: AI_MODEL_FAVORITES_QUERY_KEY,
    queryFn: async () => unwrapApi((await integrationsApi().get("/ai/model-favorites")).data),
    staleTime: 5 * 6e4
  });
  useAiModelFavoritesRealtime();
  const mutation = useMutation5({
    mutationKey: MUTATION_KEY,
    mutationFn: async ({ provider, model, favorite }) => {
      const body = { provider, model };
      const response = favorite ? await integrationsApi().post("/ai/model-favorites", body) : await integrationsApi().delete("/ai/model-favorites", { data: body });
      return unwrapApi(response.data);
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
      const previous = queryClient.getQueryData(AI_MODEL_FAVORITES_QUERY_KEY);
      const list = (previous?.favorites ?? []).filter((item) => !sameFavorite(item, input));
      const next = input.favorite ? [...list, { provider: input.provider, model: input.model }] : list;
      queryClient.setQueryData(AI_MODEL_FAVORITES_QUERY_KEY, { favorites: next });
    },
    onError: (error, input) => {
      toast7.error(apiErrorMessage(error, input.favorite ? "N\xE3o foi poss\xEDvel favoritar o modelo" : "N\xE3o foi poss\xEDvel remover o modelo dos favoritos"));
    },
    // Várias estrelas seguidas: nem a resposta (só traz o estado daquele momento) nem um snapshot
    // antigo servem de verdade. Quando a última mutação em voo termina, o servidor decide: o que
    // falhou volta ao estado real e o que foi gravado continua, sem apagar o clique seguinte.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: MUTATION_KEY }) === 1) void queryClient.invalidateQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
    }
  });
  const favorites = query.data?.favorites ?? EMPTY;
  const { mutate } = mutation;
  const isFavorite = useCallback3((provider, model) => favorites.some((item) => item.provider === provider && item.model === model), [favorites]);
  return { favorites, isFavorite, setFavorite: mutate };
}

// src/integrations/ia/features/ai/model-favorites/logic.ts
function favoriteSetFor(favorites, provider) {
  if (!provider) return /* @__PURE__ */ new Set();
  return new Set(favorites.filter((item) => item.provider === provider).map((item) => item.model));
}

// src/integrations/ia/features/ai/components/model-picker/ModelFavoriteButton.tsx
import { motion as motion20, useReducedMotion as useReducedMotion11 } from "framer-motion";
import { Star as Star2 } from "lucide-react";
import { jsx as jsx54, jsxs as jsxs47 } from "react/jsx-runtime";
var FAVORITE_MODEL_LABEL = "Favoritar modelo";
var UNFAVORITE_MODEL_LABEL = "Remover dos favoritos";
function ModelFavoriteButton({ favorite, onToggle }) {
  const reduce = useReducedMotion11();
  const label = favorite ? UNFAVORITE_MODEL_LABEL : FAVORITE_MODEL_LABEL;
  return /* @__PURE__ */ jsx54(TooltipProvider, { delayDuration: 300, children: /* @__PURE__ */ jsxs47(Tooltip, { children: [
    /* @__PURE__ */ jsx54(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx54(
      "button",
      {
        type: "button",
        "aria-label": label,
        "aria-pressed": favorite,
        onMouseDown: (event) => event.preventDefault(),
        onClick: (event) => {
          event.stopPropagation();
          onToggle();
        },
        className: "flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        children: /* @__PURE__ */ jsx54(motion20.span, { initial: reduce ? false : { scale: 0.6 }, animate: { scale: 1 }, transition: { type: "spring", stiffness: 500, damping: 18 }, className: "flex", children: /* @__PURE__ */ jsx54(Star2, { "aria-hidden": true, className: cn("size-4", favorite && "fill-primary text-primary") }) }, favorite ? "on" : "off")
      }
    ) }),
    /* @__PURE__ */ jsx54(TooltipContent, { className: "text-xs", children: label })
  ] }) });
}

// src/integrations/ia/features/ai/components/model-picker/useModelFavoritePicker.tsx
import { jsx as jsx55 } from "react/jsx-runtime";
function useModelFavoritePicker(provider) {
  const { favorites, setFavorite } = useAiModelFavorites();
  const set = useMemo12(() => favoriteSetFor(favorites, provider), [favorites, provider]);
  const pinFirst = useCallback4((item) => set.has(item.id), [set]);
  const renderItemAction = useCallback4(
    (item) => {
      if (!provider) return null;
      const favorite = set.has(item.id);
      return /* @__PURE__ */ jsx55(ModelFavoriteButton, { favorite, onToggle: () => setFavorite({ provider, model: item.id, favorite: !favorite }) });
    },
    [provider, set, setFavorite]
  );
  return useMemo12(() => provider ? { pinFirst, renderItemAction } : {}, [provider, pinFirst, renderItemAction]);
}

// src/integrations/ia/features/ai/components/ModelFields.tsx
import { jsx as jsx56, jsxs as jsxs48 } from "react/jsx-runtime";
var DEFAULT_OPTION = "__default__";
function ModelOption({ model }) {
  return /* @__PURE__ */ jsxs48("span", { className: "flex min-w-0 flex-1 items-center gap-2", children: [
    /* @__PURE__ */ jsxs48("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx56("span", { className: "block truncate font-medium", children: model.name }),
      /* @__PURE__ */ jsx56("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })
    ] }),
    model.free && /* @__PURE__ */ jsx56("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\xE1tis" })
  ] });
}
function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder = "Escolha o modelo", onPick }) {
  const favorites = useModelFavoritePicker(provider);
  const model = models.data?.find((item) => item.id === modelId);
  return /* @__PURE__ */ jsx56(Field, { id, label: "Modelo", error: error ?? (models.isError ? apiErrorMessage(models.error, "N\xE3o foi poss\xEDvel listar os modelos") : void 0), children: /* @__PURE__ */ jsx56(
    SearchPicker,
    {
      trigger: /* @__PURE__ */ jsx56(FieldTrigger, { id, placeholder, invalid: Boolean(error), value: model ? model.name : modelId || void 0, disabled }),
      items: models.data ?? [],
      getKey: (item) => item.id,
      searchKeys: ["name", "id", "group"],
      renderItem: (item) => /* @__PURE__ */ jsx56(ModelOption, { model: item }),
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
  return /* @__PURE__ */ jsx56(Field, { id, label, children: /* @__PURE__ */ jsxs48(Select, { value: value ?? DEFAULT_OPTION, onValueChange: (next) => onChange(next === DEFAULT_OPTION ? null : next), children: [
    /* @__PURE__ */ jsx56(SelectTrigger, { id, className: "w-full", children: /* @__PURE__ */ jsx56(SelectValue, {}) }),
    /* @__PURE__ */ jsxs48(SelectContent, { children: [
      /* @__PURE__ */ jsx56(SelectItem, { value: DEFAULT_OPTION, children: "Padr\xE3o do modelo" }),
      variants.map((variant) => /* @__PURE__ */ jsx56(SelectItem, { value: variant, children: variant }, variant))
    ] })
  ] }) });
}

// src/integrations/ia/features/ai/components/TemperatureInput.tsx
import { jsx as jsx57 } from "react/jsx-runtime";
var temperatureFromText = (text) => text.trim() === "" ? null : Number(text);
function TemperatureInput({ id, value, onChange, disabled, ...rest }) {
  return /* @__PURE__ */ jsx57(Input, { id, type: "number", step: "0.1", min: 0, max: 2, placeholder: "Padr\xE3o do modelo", value: value ?? "", disabled, "aria-invalid": rest["aria-invalid"], onChange: (event) => onChange(temperatureFromText(event.target.value)) });
}

// src/integrations/ia/features/ai/components/shared/ProviderModelCard.tsx
import { Controller as Controller3, useWatch as useWatch2 } from "react-hook-form";

// src/integrations/ia/features/ai/components/AiProviderTabs.tsx
import { jsx as jsx58 } from "react/jsx-runtime";
function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions = [], emptyText, disabled }) {
  const anyConnected = allowed.some((providerId) => providers.find((item) => item.id === providerId)?.connected);
  if (emptyText && !anyConnected && extraOptions.length === 0) return /* @__PURE__ */ jsx58("p", { className: "rounded-md border border-dashed p-3 text-sm text-muted-foreground", children: emptyText });
  const extra = (position) => extraOptions.filter((option) => (option.position ?? "start") === position).map((option) => ({ value: option.value, label: option.label, tooltip: option.tooltip }));
  const options = [
    ...extra("start"),
    ...allowed.map((providerId) => {
      const connected = providers.find((item) => item.id === providerId)?.connected === true;
      const name3 = getAiProvider(providerId).name;
      return { value: providerId, label: name3, disabled: !connected, title: connected ? void 0 : `${name3}: n\xE3o conectado` };
    }),
    ...extra("end")
  ];
  return /* @__PURE__ */ jsx58(OptionTabs, { id, options, value: value ?? "", onChange, disabled, className: "w-full flex-wrap" });
}

// src/integrations/ia/features/ai/components/model-picker/FallbackModelsField.tsx
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence as AnimatePresence10, motion as motion21, useReducedMotion as useReducedMotion12 } from "framer-motion";
import { GripVertical, Plus as Plus4, Trash2 as Trash24 } from "lucide-react";

// src/integrations/ia/features/ai/model-fallbacks.ts
import { z as z7 } from "zod";
var MAX_MODEL_FALLBACKS = 5;
var modelChoiceSchema = z7.object({
  model: z7.string().trim().min(1, "Escolha o modelo").max(200),
  variant: z7.string().trim().max(50).nullable()
});
var fallbackListSchema = z7.array(modelChoiceSchema).max(MAX_MODEL_FALLBACKS, `At\xE9 ${MAX_MODEL_FALLBACKS} modelos de fallback`);
var sameModelChoice = (a, b) => a.model === b.model && (a.variant ?? null) === (b.variant ?? null);
function fallbackConflict(list, index, primary) {
  const item = list[index];
  if (!item) return null;
  if (primary.model && sameModelChoice(item, primary)) return "primary";
  if (list.slice(0, index).some((other) => sameModelChoice(other, item))) return "duplicate";
  return null;
}

// src/integrations/ia/features/ai/components/model-picker/ModelSearchPicker.tsx
import { jsx as jsx59, jsxs as jsxs49 } from "react/jsx-runtime";
function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth = false, align }) {
  const favorites = useModelFavoritePicker("opencode");
  return /* @__PURE__ */ jsx59(
    SearchPicker,
    {
      trigger,
      items: models.data ?? [],
      getKey: (item) => item.id,
      searchKeys: ["name", "id", "group"],
      renderItem: (item) => /* @__PURE__ */ jsxs49("span", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsx59("span", { className: "block truncate font-medium", children: item.name }),
        /* @__PURE__ */ jsx59("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: item.id })
      ] }),
      ...favorites,
      onPick,
      loading: models.isLoading,
      disabled,
      matchTriggerWidth,
      align,
      contentClassName: matchTriggerWidth ? void 0 : "w-80",
      placeholder: "Buscar modelo",
      searchLabel: "Buscar modelo",
      listLabel: "Modelos",
      emptyText: "Nenhum modelo dispon\xEDvel",
      emptySearchText: "Nenhum modelo encontrado",
      footer
    }
  );
}

// src/integrations/ia/features/ai/components/model-picker/FallbackModelsField.tsx
import { jsx as jsx60, jsxs as jsxs50 } from "react/jsx-runtime";
var DEFAULT_OPTION2 = "__default__";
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
  return /* @__PURE__ */ jsxs50("div", { className: "space-y-2", role: "group", "aria-labelledby": `${id}-label`, children: [
    /* @__PURE__ */ jsxs50("div", { children: [
      /* @__PURE__ */ jsx60("p", { id: `${id}-label`, className: "text-sm font-medium", children: "Modelos de fallback" }),
      /* @__PURE__ */ jsx60("p", { className: "text-xs text-muted-foreground", children: "Tentados em ordem, no mesmo turno, quando o modelo falha no provedor (limite de uso, cota, indispon\xEDvel). O agente continua o mesmo." })
    ] }),
    /* @__PURE__ */ jsx60(DndContext, { sensors, collisionDetection: closestCenter, onDragEnd, children: /* @__PURE__ */ jsx60(SortableContext, { items: ids, strategy: verticalListSortingStrategy, children: /* @__PURE__ */ jsx60("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx60(AnimatePresence10, { initial: false, children: value.map((item, index) => /* @__PURE__ */ jsx60(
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
    value.length < MAX_MODEL_FALLBACKS ? /* @__PURE__ */ jsx60(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsxs50(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5", children: [
          /* @__PURE__ */ jsx60(Plus4, { className: "h-3.5 w-3.5", "aria-hidden": true }),
          " Adicionar fallback"
        ] }),
        models,
        onPick: (model) => onChange([...value, { model: model.id, variant: null }]),
        align: "start"
      }
    ) : /* @__PURE__ */ jsxs50("p", { className: "text-xs text-muted-foreground", children: [
      "Limite de ",
      MAX_MODEL_FALLBACKS,
      " modelos de fallback."
    ] })
  ] });
}
function FallbackRow({ sortableId, rowId, index, item, models, issue, onPick, onVariant, onRemove }) {
  const reduced = useReducedMotion12();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortableId });
  const model = models.data?.find((entry) => entry.id === item.model);
  return /* @__PURE__ */ jsx60(
    motion21.li,
    {
      ref: setNodeRef,
      style: { transform: CSS.Transform.toString(transform), transition },
      initial: reduced ? false : { opacity: 0, y: 4 },
      animate: { opacity: 1, y: 0 },
      exit: reduced ? { opacity: 0 } : { opacity: 0, height: 0 },
      transition: { duration: 0.18 },
      className: isDragging ? "relative z-10 opacity-80" : void 0,
      children: /* @__PURE__ */ jsxs50("div", { className: "flex items-start gap-2", children: [
        /* @__PURE__ */ jsx60("button", { type: "button", className: "mt-2 cursor-grab text-muted-foreground hover:text-foreground", "aria-label": `Arrastar o fallback ${index + 1}`, ...attributes, ...listeners, children: /* @__PURE__ */ jsx60(GripVertical, { className: "h-4 w-4", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs50("span", { className: "mt-2 w-4 shrink-0 text-xs text-muted-foreground", children: [
          index + 1,
          "."
        ] }),
        /* @__PURE__ */ jsxs50("div", { className: "grid min-w-0 flex-1 gap-2 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsx60("div", { className: model && model.variants.length > 0 ? "min-w-0" : "min-w-0 sm:col-span-2", children: /* @__PURE__ */ jsx60(ModelSearchPicker, { trigger: /* @__PURE__ */ jsx60(FieldTrigger, { id: `${rowId}-model`, placeholder: "Escolha o modelo", value: model ? model.name : item.model }), models, onPick, matchTriggerWidth: true }) }),
          model && model.variants.length > 0 && /* @__PURE__ */ jsxs50(Select, { value: item.variant ?? DEFAULT_OPTION2, onValueChange: (next) => onVariant(next === DEFAULT_OPTION2 ? null : next), children: [
            /* @__PURE__ */ jsx60(SelectTrigger, { id: `${rowId}-variant`, className: "w-full", "aria-label": `Variante do fallback ${index + 1}`, children: /* @__PURE__ */ jsx60(SelectValue, {}) }),
            /* @__PURE__ */ jsxs50(SelectContent, { children: [
              /* @__PURE__ */ jsx60(SelectItem, { value: DEFAULT_OPTION2, children: "Padr\xE3o do modelo" }),
              model.variants.map((variant) => /* @__PURE__ */ jsx60(SelectItem, { value: variant, children: variant }, variant))
            ] })
          ] }),
          issue && /* @__PURE__ */ jsx60("p", { className: "text-xs text-destructive sm:col-span-2", children: issue })
        ] }),
        /* @__PURE__ */ jsx60(Button, { type: "button", variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0", "aria-label": `Remover o fallback ${index + 1}`, onClick: onRemove, children: /* @__PURE__ */ jsx60(Trash24, { className: "h-4 w-4", "aria-hidden": true }) })
      ] })
    }
  );
}

// src/integrations/ia/features/ai/components/shared/ProviderModelCard.tsx
import { jsx as jsx61, jsxs as jsxs51 } from "react/jsx-runtime";
var DEFAULT_OPTION3 = "__default__";
var DEFAULT_NAMES = { provider: "provider", model: "model", agent: "agent", variant: "variant" };
function errorAt(errors, path) {
  const value = path.split(".").reduce((node, key2) => node && typeof node === "object" ? node[key2] : void 0, errors);
  return value && typeof value === "object" && "message" in value ? String(value.message ?? "") || void 0 : void 0;
}
function ProviderModelCard({ form, providers, onProviderChange, fixedProvider, names: names3 = DEFAULT_NAMES, hideAgent = false, idPrefix = "ai", fallbacksName }) {
  const cardForm = form;
  const errors = cardForm.formState.errors;
  const watchedProvider = useWatch2({ control: cardForm.control, name: names3.provider });
  const provider = fixedProvider ?? watchedProvider ?? null;
  const modelId = useWatch2({ control: cardForm.control, name: names3.model });
  const variantId = useWatch2({ control: cardForm.control, name: names3.variant });
  const def = provider ? getAiProvider(provider) : null;
  const models = useAiModels(provider);
  const agents = useAiAgents(def?.supportsAgent === true && !hideAgent);
  const model = models.data?.find((item) => item.id === modelId);
  return /* @__PURE__ */ jsxs51(Card, { children: [
    /* @__PURE__ */ jsxs51(CardHeader, { children: [
      /* @__PURE__ */ jsx61(CardTitle, { className: "text-base", children: "Provedor e modelo" }),
      /* @__PURE__ */ jsx61(CardDescription, { children: "S\xF3 os provedores conectados podem ser escolhidos. Configure e teste-os na aba Provedores." })
    ] }),
    /* @__PURE__ */ jsxs51(CardContent, { className: "space-y-5", children: [
      !fixedProvider && /* @__PURE__ */ jsx61(Field, { id: `${idPrefix}-provider`, label: "Provedor", error: errorAt(errors, names3.provider), children: /* @__PURE__ */ jsx61(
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
      /* @__PURE__ */ jsxs51("div", { className: FORM_GRID_WIDE, children: [
        /* @__PURE__ */ jsx61(
          ModelPickerField,
          {
            id: `${idPrefix}-model`,
            provider,
            models,
            modelId,
            error: errorAt(errors, names3.model),
            disabled: !provider,
            placeholder: provider ? "Escolha o modelo" : "Escolha o provedor primeiro",
            onPick: (item) => {
              cardForm.setValue(names3.model, item.id, { shouldDirty: true, shouldValidate: true });
              cardForm.setValue(names3.variant, null, { shouldDirty: true });
            }
          }
        ),
        def && model && model.variants.length > 0 && /* @__PURE__ */ jsx61(
          Controller3,
          {
            control: cardForm.control,
            name: names3.variant,
            render: ({ field }) => /* @__PURE__ */ jsx61(VariantSelectField, { id: `${idPrefix}-variant`, label: def.variantLabel, variants: model.variants, value: field.value ?? null, onChange: field.onChange })
          }
        ),
        def?.supportsAgent && !hideAgent && /* @__PURE__ */ jsx61(Field, { id: `${idPrefix}-agent`, label: "Agente do OpenCode", error: agents.isError ? apiErrorMessage(agents.error, "N\xE3o foi poss\xEDvel listar os agentes") : void 0, children: /* @__PURE__ */ jsx61(
          Controller3,
          {
            control: cardForm.control,
            name: names3.agent,
            render: ({ field }) => /* @__PURE__ */ jsxs51(Select, { value: field.value ?? DEFAULT_OPTION3, onValueChange: (value) => field.onChange(value === DEFAULT_OPTION3 ? null : value), children: [
              /* @__PURE__ */ jsx61(SelectTrigger, { id: `${idPrefix}-agent`, className: "w-full", children: /* @__PURE__ */ jsx61(SelectValue, {}) }),
              /* @__PURE__ */ jsxs51(SelectContent, { children: [
                /* @__PURE__ */ jsx61(SelectItem, { value: DEFAULT_OPTION3, children: "Padr\xE3o do servidor" }),
                (agents.data ?? []).map((agent) => /* @__PURE__ */ jsx61(SelectItem, { value: agent.id, children: agent.name }, agent.id))
              ] })
            ] })
          }
        ) })
      ] }),
      fallbacksName && provider === "opencode" && /* @__PURE__ */ jsx61(
        Controller3,
        {
          control: cardForm.control,
          name: fallbacksName,
          render: ({ field }) => /* @__PURE__ */ jsx61(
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

// src/integrations/ia/features/ai/components/shared/PromptSamplingFields.tsx
import { AnimatePresence as AnimatePresence11, motion as motion22 } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { Controller as Controller4, useWatch as useWatch3 } from "react-hook-form";
import { Fragment as Fragment9, jsx as jsx62, jsxs as jsxs52 } from "react/jsx-runtime";
var toNumberOrNull = (value) => value.trim() === "" ? null : Number(value);
function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }) {
  const errors = form.formState.errors;
  const provider = useWatch3({ control: form.control, name: "provider" });
  const sampling = provider ? getAiProvider(provider).supportsSampling : false;
  return /* @__PURE__ */ jsxs52(Fragment9, { children: [
    /* @__PURE__ */ jsx62(AnimatePresence11, { initial: false, children: sampling && /* @__PURE__ */ jsx62(motion22.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2 }, className: "overflow-hidden", children: /* @__PURE__ */ jsxs52("div", { className: FORM_GRID_WIDE, children: [
      /* @__PURE__ */ jsx62(Field, { id: `${idPrefix}-temperature`, label: "Temperatura", error: errors.temperature?.message, children: /* @__PURE__ */ jsx62(
        Controller4,
        {
          control: form.control,
          name: "temperature",
          render: ({ field }) => /* @__PURE__ */ jsx62(TemperatureInput, { id: `${idPrefix}-temperature`, value: field.value, onChange: field.onChange })
        }
      ) }),
      /* @__PURE__ */ jsx62(Field, { id: `${idPrefix}-max-tokens`, label: "M\xE1ximo de tokens na resposta", error: errors.maxOutputTokens?.message, children: /* @__PURE__ */ jsx62(
        Controller4,
        {
          control: form.control,
          name: "maxOutputTokens",
          render: ({ field }) => /* @__PURE__ */ jsx62(Input, { id: `${idPrefix}-max-tokens`, type: "number", step: "256", min: 256, placeholder: "Padr\xE3o do modelo", value: field.value ?? "", onChange: (event) => field.onChange(toNumberOrNull(event.target.value)) })
        }
      ) })
    ] }) }, "sampling") }),
    /* @__PURE__ */ jsxs52(Field, { id: `${idPrefix}-instructions`, label: "Instru\xE7\xF5es (prompt de sistema)", error: errors.instructions?.message, children: [
      /* @__PURE__ */ jsx62(Textarea, { id: `${idPrefix}-instructions`, rows: 7, className: "font-mono text-xs", ...form.register("instructions") }),
      /* @__PURE__ */ jsx62("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxs52(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => form.setValue("instructions", defaultInstructions, { shouldDirty: true, shouldValidate: true }), children: [
        /* @__PURE__ */ jsx62(RotateCcw, { className: "h-3.5 w-3.5", "aria-hidden": true }),
        " Restaurar padr\xE3o"
      ] }) })
    ] })
  ] });
}

// src/integrations/ia/features/ai/components/model-picker/ModelVariantFields.tsx
import { Fragment as Fragment10, jsx as jsx63, jsxs as jsxs53 } from "react/jsx-runtime";
var DEFAULT_OPTION4 = "__default__";
function ModelVariantFields({ id, value, onChange, models, clearLabel, placeholder = "Modelo padr\xE3o do agente", disabled = false }) {
  const model = models.data?.find((item) => item.id === value.model);
  return /* @__PURE__ */ jsxs53(Fragment10, { children: [
    /* @__PURE__ */ jsx63(Field, { id: `${id}-model`, label: "Modelo", error: models.isError ? apiErrorMessage(models.error, "N\xE3o foi poss\xEDvel listar os modelos") : void 0, children: /* @__PURE__ */ jsx63(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsx63(FieldTrigger, { id: `${id}-model`, placeholder, value: model ? model.name : value.model || void 0, disabled }),
        models,
        disabled,
        onPick: (item) => onChange({ model: item.id, variant: null }),
        matchTriggerWidth: true,
        footer: clearLabel && value.model ? /* @__PURE__ */ jsx63("button", { type: "button", className: "w-full px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground", onClick: () => onChange({ model: null, variant: null }), children: clearLabel }) : void 0
      }
    ) }),
    model && model.variants.length > 0 && /* @__PURE__ */ jsx63(Field, { id: `${id}-variant`, label: "Variante (racioc\xEDnio)", children: /* @__PURE__ */ jsxs53(Select, { value: value.variant ?? DEFAULT_OPTION4, disabled, onValueChange: (next) => onChange({ model: model.id, variant: next === DEFAULT_OPTION4 ? null : next }), children: [
      /* @__PURE__ */ jsx63(SelectTrigger, { id: `${id}-variant`, className: "w-full", children: /* @__PURE__ */ jsx63(SelectValue, {}) }),
      /* @__PURE__ */ jsxs53(SelectContent, { children: [
        /* @__PURE__ */ jsx63(SelectItem, { value: DEFAULT_OPTION4, children: "Padr\xE3o do modelo" }),
        model.variants.map((variant) => /* @__PURE__ */ jsx63(SelectItem, { value: variant, children: variant }, variant))
      ] })
    ] }) })
  ] });
}

// src/integrations/ia/features/ai/components/model-picker/ModelOverridePicker.tsx
import { forwardRef as forwardRef4 } from "react";
import { AnimatePresence as AnimatePresence12, motion as motion23 } from "framer-motion";
import { Brain, ChevronDown as ChevronDown2, Cpu as Cpu3 } from "lucide-react";

// src/react/ui/dropdown-menu.tsx
import * as React5 from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check as Check3, ChevronRight as ChevronRight3, Circle } from "lucide-react";
import { jsx as jsx64, jsxs as jsxs54 } from "react/jsx-runtime";
var DropdownMenu = DropdownMenuPrimitive.Root;
var DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
var DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;
var DropdownMenuSubTrigger = React5.forwardRef(({ className, inset, children, ...props }, ref) => /* @__PURE__ */ jsxs54(
  DropdownMenuPrimitive.SubTrigger,
  {
    ref,
    className: cn(
      "flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      inset && "pl-8",
      className
    ),
    ...props,
    children: [
      children,
      /* @__PURE__ */ jsx64(ChevronRight3, { className: "ml-auto" })
    ]
  }
));
DropdownMenuSubTrigger.displayName = DropdownMenuPrimitive.SubTrigger.displayName;
var DropdownMenuSubContent = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx64(
  DropdownMenuPrimitive.SubContent,
  {
    ref,
    className: cn(
      "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[var(--radix-dropdown-menu-content-transform-origin)]",
      className
    ),
    ...props
  }
));
DropdownMenuSubContent.displayName = DropdownMenuPrimitive.SubContent.displayName;
var DropdownMenuContent = React5.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ jsx64(DropdownMenuPrimitive.Portal, { container: usePortalContainer(), children: /* @__PURE__ */ jsx64(
  DropdownMenuPrimitive.Content,
  {
    ref,
    sideOffset,
    className: cn(
      "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[var(--radix-dropdown-menu-content-transform-origin)]",
      className
    ),
    ...props
  }
) }));
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;
var DropdownMenuItem = React5.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ jsx64(
  DropdownMenuPrimitive.Item,
  {
    ref,
    className: cn(
      "relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0",
      inset && "pl-8",
      className
    ),
    ...props
  }
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;
var DropdownMenuCheckboxItem = React5.forwardRef(({ className, children, checked, ...props }, ref) => /* @__PURE__ */ jsxs54(
  DropdownMenuPrimitive.CheckboxItem,
  {
    ref,
    className: cn(
      "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    checked,
    ...props,
    children: [
      /* @__PURE__ */ jsx64("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx64(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx64(Check3, { className: "h-4 w-4" }) }) }),
      children
    ]
  }
));
DropdownMenuCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName;
var DropdownMenuRadioItem = React5.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs54(
  DropdownMenuPrimitive.RadioItem,
  {
    ref,
    className: cn(
      "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsx64("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx64(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx64(Circle, { className: "h-2 w-2 fill-current" }) }) }),
      children
    ]
  }
));
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;
var DropdownMenuLabel = React5.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ jsx64(
  DropdownMenuPrimitive.Label,
  {
    ref,
    className: cn(
      "px-2 py-1.5 text-sm font-semibold",
      inset && "pl-8",
      className
    ),
    ...props
  }
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;
var DropdownMenuSeparator = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx64(
  DropdownMenuPrimitive.Separator,
  {
    ref,
    className: cn("-mx-1 my-1 h-px bg-muted", className),
    ...props
  }
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;
var DropdownMenuShortcut = ({
  className,
  ...props
}) => {
  return /* @__PURE__ */ jsx64(
    "span",
    {
      className: cn("ml-auto text-xs tracking-widest opacity-60", className),
      ...props
    }
  );
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";

// src/integrations/ia/features/ai/components/model-picker/ModelOverridePicker.tsx
import { jsx as jsx65, jsxs as jsxs55 } from "react/jsx-runtime";
var DEFAULT_VARIANT = "__default__";
var ModelTrigger = forwardRef4(({ name: name3, overridden, className, ...props }, ref) => /* @__PURE__ */ jsxs55(Button, { ref, type: "button", variant: "outline", size: "sm", className: cn("h-8 max-w-full gap-1.5 text-xs", overridden && "border-primary/60 text-primary", className), ...props, children: [
  /* @__PURE__ */ jsx65(Cpu3, { className: "h-3.5 w-3.5 shrink-0", "aria-hidden": true }),
  /* @__PURE__ */ jsx65("span", { className: "truncate", children: name3 }),
  /* @__PURE__ */ jsx65(ChevronDown2, { className: "h-3.5 w-3.5 shrink-0 opacity-50", "aria-hidden": true })
] }));
ModelTrigger.displayName = "ModelTrigger";
function ModelOverridePicker({ id, label, choice, disabled = false, onChange, models: provided, className }) {
  const own = useAiModels("opencode", !provided);
  const models = provided ?? own;
  const model = models.data?.find((item) => item.id === choice.model);
  const name3 = model?.name ?? choice.model ?? "Padr\xE3o do agente";
  const state = choice.overridden ? "trocado" : "padr\xE3o";
  const description = `${label}: ${name3} (${state})`;
  const variantText = choice.variant ?? "padr\xE3o do modelo";
  return /* @__PURE__ */ jsxs55("div", { className: cn("flex min-w-0 items-center gap-1.5", className), children: [
    /* @__PURE__ */ jsx65(
      ModelSearchPicker,
      {
        trigger: /* @__PURE__ */ jsx65(ModelTrigger, { id, name: name3, overridden: choice.overridden, "aria-label": `${description} \u2014 trocar o modelo`, title: `${description}. Trocar o modelo: vale a partir do pr\xF3ximo turno` }),
        models,
        disabled,
        align: "start",
        onPick: (item) => item.id !== choice.model && onChange({ model: item.id, variant: null }),
        footer: choice.overridden ? /* @__PURE__ */ jsx65("button", { type: "button", className: "w-full px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground", onClick: () => onChange({ model: null, variant: null }), children: "Voltar ao padr\xE3o" }) : void 0
      }
    ),
    /* @__PURE__ */ jsx65(AnimatePresence12, { initial: false, children: model && model.variants.length > 0 && /* @__PURE__ */ jsx65(motion23.div, { initial: { opacity: 0, x: -4 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -4 }, transition: { duration: 0.16 }, className: "flex shrink-0 items-center", children: /* @__PURE__ */ jsxs55(DropdownMenu, { children: [
      /* @__PURE__ */ jsx65(DropdownMenuTrigger, { asChild: true, disabled, children: /* @__PURE__ */ jsx65(
        Button,
        {
          id: `${id}-variant`,
          type: "button",
          variant: "outline",
          size: "icon",
          className: cn("h-8 w-8 shrink-0", choice.variant && "border-primary/60 text-primary"),
          "aria-label": `Esfor\xE7o de racioc\xEDnio: ${variantText} \u2014 trocar`,
          title: `Esfor\xE7o de racioc\xEDnio: ${variantText}`,
          children: /* @__PURE__ */ jsx65(Brain, { className: "h-3.5 w-3.5", "aria-hidden": true })
        }
      ) }),
      /* @__PURE__ */ jsxs55(DropdownMenuContent, { align: "start", children: [
        /* @__PURE__ */ jsx65(DropdownMenuLabel, { className: "text-xs", children: "Esfor\xE7o de racioc\xEDnio" }),
        /* @__PURE__ */ jsxs55(DropdownMenuRadioGroup, { value: choice.variant ?? DEFAULT_VARIANT, onValueChange: (next) => onChange({ model: model.id, variant: next === DEFAULT_VARIANT ? null : next }), children: [
          /* @__PURE__ */ jsx65(DropdownMenuRadioItem, { value: DEFAULT_VARIANT, children: "Padr\xE3o do modelo" }),
          model.variants.map((variant) => /* @__PURE__ */ jsx65(DropdownMenuRadioItem, { value: variant, children: variant }, variant))
        ] })
      ] })
    ] }) }, "variant") })
  ] });
}

// src/integrations/ia/react.tsx
import { jsx as jsx66 } from "react/jsx-runtime";
var PROVIDER_IDS = ["ai_opencode", "ai_gemini", "ai_anthropic", "ai_openai", "ai_deepseek", "ai_opencode_go", "ai_command_code", "ai_jev"];
function aiClientAdapters(options = {}) {
  const { tabs, aliases, useHubEffects, providerTabs, hubPages } = options;
  const Hub = (props) => /* @__PURE__ */ jsx66(AiEditorForm, { ...props, tabs, aliases, useHubEffects });
  const Provider = (props) => /* @__PURE__ */ jsx66(AiProviderEditorForm, { ...props, providerTabs });
  return [
    defineIntegrationClient({ id: AI_HUB_ID, editor: Hub, pages: hubPages }),
    ...PROVIDER_IDS.map((id) => defineIntegrationClient({ id, editor: Provider })),
    defineIntegrationClient({ kind: AI_CUSTOM_PROVIDER_KIND, editor: Provider })
  ];
}
export {
  AI_CUSTOM_PROVIDERS_KEY,
  AI_PROVIDERS_TAB_ID,
  AI_QUERY_KEY,
  AiEditorForm,
  AiModelsCard,
  AiProviderEditorForm,
  AiProviderTabs,
  AiProvidersTab,
  ApiKeysCard,
  CustomProviderCard,
  CustomProviderDialog,
  FAVORITE_MODEL_LABEL,
  FallbackModelsField,
  ModelFavoriteButton,
  ModelOption,
  ModelOverridePicker,
  ModelPickerField,
  ModelSearchPicker,
  ModelVariantFields,
  PromptSamplingFieldsBlock,
  ProviderModelCard,
  ProviderUsageCard,
  SubscriptionUsageTab,
  TemperatureInput,
  UNFAVORITE_MODEL_LABEL,
  UsageBreakdownTable,
  UsageFiltersBar,
  UsageKeySelect,
  UsageRefreshButton,
  VariantSelectField,
  aiApiKeysKey,
  aiClientAdapters,
  describeFallbacks,
  fallbackIssue,
  toProviderStatuses,
  useAiAgents,
  useAiApiKeys,
  useAiApiKeysRealtime,
  useAiCustomProviders,
  useAiCustomProvidersRealtime,
  useAiModelFavorites,
  useAiModelFavoritesRealtime,
  useAiModels,
  useAiProviderStatuses,
  useAiSkills,
  useCreateAiApiKey,
  useCreateAiCustomProvider,
  useDeleteAiCustomProvider,
  useJevUsage,
  useMakePrimaryAiApiKey,
  useModelFavoritePicker,
  useProviderUsage,
  useRefreshAiModels,
  useRefreshAiSkills,
  useRemoveAiApiKey,
  useToggleAiApiKey,
  useUpdateAiApiKey,
  useUpdateAiCustomProvider,
  useUpdateAiKeyBilling,
  useUsageKeyFilter,
  useUsageRange
};
