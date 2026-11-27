"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Field } from "../../../../../../react/ui/field.js";
import { FieldTrigger } from "../../../../../../react/ui/field-trigger.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../../react/ui/select.js";
import { apiErrorMessage } from "../../../../../../react/runtime.js";
import { ModelSearchPicker } from "./ModelSearchPicker.js";
const DEFAULT_OPTION = "__default__";
/**
 * Campos **Modelo** (busca de modelos do OpenCode) e **Variante (raciocínio)**, esta só quando o
 * modelo tem variantes. Compartilhados pelas etapas da configuração (padrão e central) e pela
 * configuração de modelos da mesa e do fork. Fragmento: os campos entram na grade do pai.
 * Trocar o modelo zera a variante.
 */
export function ModelVariantFields({ id, value, onChange, models, clearLabel, placeholder = "Modelo padrão do agente", disabled = false }) {
    const model = models.data?.find((item) => item.id === value.model);
    return (_jsxs(_Fragment, { children: [_jsx(Field, { id: `${id}-model`, label: "Modelo", error: models.isError ? apiErrorMessage(models.error, "Não foi possível listar os modelos") : undefined, children: _jsx(ModelSearchPicker, { trigger: _jsx(FieldTrigger, { id: `${id}-model`, placeholder: placeholder, value: model ? model.name : value.model || undefined, disabled: disabled }), models: models, disabled: disabled, 
                    // Escolher qualquer modelo (inclusive o que já está no campo) grava e zera a variante: repetir o
                    // modelo herdado é como se fixa o modelo na mesa e, na central, como se volta à variante padrão.
                    onPick: (item) => onChange({ model: item.id, variant: null }), matchTriggerWidth: true, footer: clearLabel && value.model ? (_jsx("button", { type: "button", className: "w-full px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground", onClick: () => onChange({ model: null, variant: null }), children: clearLabel })) : undefined }) }), model && model.variants.length > 0 && (_jsx(Field, { id: `${id}-variant`, label: "Variante (racioc\u00EDnio)", children: _jsxs(Select, { value: value.variant ?? DEFAULT_OPTION, disabled: disabled, onValueChange: (next) => onChange({ model: model.id, variant: next === DEFAULT_OPTION ? null : next }), children: [_jsx(SelectTrigger, { id: `${id}-variant`, className: "w-full", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT_OPTION, children: "Padr\u00E3o do modelo" }), model.variants.map((variant) => (_jsx(SelectItem, { value: variant, children: variant }, variant)))] })] }) }))] }));
}
