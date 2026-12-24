"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Controller, useWatch } from "react-hook-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card.js";
import { Field } from "../../../../../../react/ui/field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../../react/ui/select.js";
import { apiErrorMessage } from "../../../../../../react/runtime.js";
import { FORM_GRID_WIDE } from "../../../../../../react/ui/form-grid.js";
import { getAiProvider } from "../../../../ai/providers.js";
import { useAiAgents, useAiModelsByModality } from "../../hooks/useAi.js";
import { AiProviderTabs } from "../AiProviderTabs.js";
import { modelModalityOf, ModelPickerField, VariantSelectField } from "../ModelFields.js";
import { FallbackModelsField } from "../model-picker/FallbackModelsField.js";
const DEFAULT_OPTION = "__default__";
const DEFAULT_NAMES = { provider: "provider", model: "model", agent: "agent", variant: "variant" };
/** Mensagem de erro de um caminho com pontos (`opex.model`). */
function errorAt(errors, path) {
    const value = path.split(".").reduce((node, key) => (node && typeof node === "object" ? node[key] : undefined), errors);
    return value && typeof value === "object" && "message" in value ? String(value.message ?? "") || undefined : undefined;
}
/** Provedor (só os conectados), modelo, agente (OpenCode) e variante/raciocínio. */
export function ProviderModelCard({ form, providers, onProviderChange, fixedProvider, names = DEFAULT_NAMES, hideAgent = false, idPrefix = "ai", fallbacksName, fallbacksForAnyProvider = false, fallbackVariants = true, fallbacksDescription, description, disabled = false, children, modalities }) {
    const cardForm = form;
    const errors = cardForm.formState.errors;
    const watchedProvider = useWatch({ control: cardForm.control, name: names.provider });
    const provider = fixedProvider ?? watchedProvider ?? null;
    const modelId = useWatch({ control: cardForm.control, name: names.model });
    const variantId = useWatch({ control: cardForm.control, name: names.variant });
    const modalityName = modalities && names.modality ? names.modality : null;
    const watchedModality = useWatch({ control: cardForm.control, name: modalityName ?? names.model, disabled: !modalityName });
    const modality = modalityName ? (watchedModality === "decision" ? "decision" : "text") : null;
    const def = provider ? getAiProvider(provider) : null;
    const models = useAiModelsByModality(provider, modalities);
    const agents = useAiAgents(def?.supportsAgent === true && !hideAgent);
    // Modalidade salva conhecida: só a entrada da mesma modalidade (o mesmo id na outra não empresta variantes).
    const model = models.data?.find((item) => item.id === modelId && (!modality || modelModalityOf(item) === modality));
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: "Provedor e modelo" }), _jsx(CardDescription, { children: description ?? "Só os provedores conectados podem ser escolhidos. Configure e teste-os em Provedores de IA." })] }), _jsxs(CardContent, { className: "space-y-5", children: [!fixedProvider && (_jsx(Field, { id: `${idPrefix}-provider`, label: "Provedor", error: errorAt(errors, names.provider), children: _jsx(AiProviderTabs, { id: `${idPrefix}-provider`, providers: providers, allowed: providers.map((item) => item.id), value: provider, disabled: disabled, onChange: (next) => onProviderChange?.(next), emptyText: "Nenhum provedor conectado: configure e teste um provedor em Provedores de IA." }) })), _jsxs("div", { className: FORM_GRID_WIDE, children: [_jsx(ModelPickerField, { id: `${idPrefix}-model`, provider: provider, models: models, modelId: modelId, error: errorAt(errors, names.model), disabled: disabled || !provider, placeholder: provider ? "Escolha o modelo" : "Escolha o provedor primeiro", modality: modality, onPick: (item) => {
                                    cardForm.setValue(names.model, item.id, { shouldDirty: true, shouldValidate: true });
                                    cardForm.setValue(names.variant, null, { shouldDirty: true });
                                    if (modalityName)
                                        cardForm.setValue(modalityName, modelModalityOf(item), { shouldDirty: true, shouldValidate: true });
                                } }), def && model && model.variants.length > 0 && (_jsx(Controller, { control: cardForm.control, name: names.variant, render: ({ field }) => _jsx(VariantSelectField, { id: `${idPrefix}-variant`, label: def.variantLabel, variants: model.variants, value: field.value ?? null, onChange: field.onChange }) })), def?.supportsAgent && !hideAgent && (_jsx(Field, { id: `${idPrefix}-agent`, label: "Agente do OpenCode", error: agents.isError ? apiErrorMessage(agents.error, "Não foi possível listar os agentes") : undefined, children: _jsx(Controller, { control: cardForm.control, name: names.agent, render: ({ field }) => (_jsxs(Select, { value: field.value ?? DEFAULT_OPTION, onValueChange: (value) => field.onChange(value === DEFAULT_OPTION ? null : value), children: [_jsx(SelectTrigger, { id: `${idPrefix}-agent`, className: "w-full", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\u00E3o do servidor" }), (agents.data ?? []).map((agent) => (_jsx(SelectItem, { value: agent.id, children: agent.name }, agent.id)))] })] })) }) }))] }), fallbacksName && (provider === "opencode" || (fallbacksForAnyProvider && provider)) && (_jsx(Controller, { control: cardForm.control, name: fallbacksName, render: ({ field }) => (_jsx(FallbackModelsField, { id: `${idPrefix}-fallbacks`, value: field.value ?? [], onChange: (next) => cardForm.setValue(fallbacksName, next, { shouldDirty: true, shouldValidate: true }), models: models, primary: { model: modelId || null, variant: variantId ?? null }, description: fallbacksDescription, variants: fallbackVariants, disabled: disabled })) })), children] })] }));
}
