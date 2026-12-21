"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "../../../../../react/ui/button.js";
import { Field } from "../../../../../react/ui/field.js";
import { FieldTrigger } from "../../../../../react/ui/field-trigger.js";
import { SearchPicker } from "../../../../../react/ui/search-picker.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../react/ui/select.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { useModelFavoritePicker } from "./model-picker/useModelFavoritePicker.js";
const DEFAULT_OPTION = "__default__";
/** Selo "Decisão" dos modelos de decisão (OPE-268). */
export function DecisionBadge() {
    return _jsx("span", { className: "shrink-0 rounded border border-primary/40 px-1.5 text-[10px] font-medium text-primary", children: "Decis\u00E3o" });
}
/** Modalidade de um modelo do catálogo (ausente = texto). */
export const modelModalityOf = (model) => (model.modality === "decision" ? "decision" : "text");
/** Chave única de um modelo na lista: o mesmo id pode ser texto e decisão (ex.: `gpt-6-luna`). */
export const modelOptionKey = (model) => `${modelModalityOf(model)}:${model.id}`;
/** Linha de um modelo na busca: nome, id e os selos "Decisão" e "grátis". */
export function ModelOption({ model }) {
    return (_jsxs("span", { className: "flex min-w-0 flex-1 items-center gap-2", children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate font-medium", children: model.name }), _jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })] }), model.modality === "decision" && _jsx(DecisionBadge, {}), model.free && _jsx("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\u00E1tis" })] }));
}
/** Aviso de falha parcial: os modelos de uma modalidade não vieram; a lista mostra os da outra (OPE-268). */
export function PartialModelsError({ partial, onRetry }) {
    const what = partial.modality === "decision" ? "os modelos de decisão" : "os modelos de texto";
    return (_jsxs("p", { role: "alert", className: "flex flex-wrap items-center gap-x-2 text-xs text-destructive", children: [_jsxs("span", { children: ["N\u00E3o foi poss\u00EDvel listar ", what, ": ", apiErrorMessage(partial.error, "tente de novo")] }), onRetry && (_jsx(Button, { type: "button", variant: "link", size: "sm", className: "h-auto p-0 text-xs", onClick: () => void onRetry(), children: "Tentar de novo" }))] }));
}
/**
 * Campo "Modelo" das features de IA: busca nos modelos do provedor (fuse.js do `SearchPicker`), com o
 * modelo salvo mostrado mesmo fora da lista e os favoritos do provedor (estrela) no topo.
 * Compartilhado pelas abas de IA, pelo Agente Opex e pelo Agente Mentor.
 */
export function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder = "Escolha o modelo", modality, onPick }) {
    const favorites = useModelFavoritePicker(provider);
    // Modalidade salva conhecida: só a entrada da mesma modalidade; sem ela, o campo mostra o id salvo.
    const model = models.data?.find((item) => item.id === modelId && (!modality || modelModalityOf(item) === modality));
    return (_jsxs(Field, { id: id, label: "Modelo", error: error ?? (models.isError ? apiErrorMessage(models.error, "Não foi possível listar os modelos") : undefined), children: [_jsx(SearchPicker, { trigger: _jsx(FieldTrigger, { id: id, placeholder: placeholder, invalid: Boolean(error), value: model ? model.name : modelId || undefined, disabled: disabled }), items: models.data ?? [], getKey: modelOptionKey, searchKeys: ["name", "id", "group"], renderItem: (item) => _jsx(ModelOption, { model: item }), ...favorites, onPick: onPick, loading: models.isLoading, disabled: disabled, matchTriggerWidth: true, placeholder: "Buscar modelo", searchLabel: "Buscar modelo", listLabel: "Modelos", emptyText: models.isError ? "Não foi possível listar os modelos" : "Nenhum modelo disponível", emptySearchText: "Nenhum modelo encontrado" }), models.partialError && _jsx(PartialModelsError, { partial: models.partialError, onRetry: models.retryFailed })] }));
}
/** Campo da variante/raciocínio do modelo: "Padrão do modelo" (`null`) ou uma das variantes. */
export function VariantSelectField({ id, label, variants, value, onChange }) {
    return (_jsx(Field, { id: id, label: label, children: _jsxs(Select, { value: value ?? DEFAULT_OPTION, onValueChange: (next) => onChange(next === DEFAULT_OPTION ? null : next), children: [_jsx(SelectTrigger, { id: id, className: "w-full", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\u00E3o do modelo" }), variants.map((variant) => (_jsx(SelectItem, { value: variant, children: variant }, variant)))] })] }) }));
}
