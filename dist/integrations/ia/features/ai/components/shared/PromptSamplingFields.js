"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { Button } from "../../../../../../react/ui/button.js";
import { Field } from "../../../../../../react/ui/field.js";
import { FORM_GRID_WIDE } from "../../../../../../react/ui/form-grid.js";
import { Input } from "../../../../../../react/ui/input.js";
import { Textarea } from "../../../../../../react/ui/textarea.js";
import { getAiProvider } from "../../../../ai/providers.js";
import { TemperatureInput } from "../TemperatureInput.js";
/** `""` no campo numérico = vazio (usa o padrão do modelo). */
const toNumberOrNull = (value) => (value.trim() === "" ? null : Number(value));
/**
 * Temperatura e máximo de tokens (só nos provedores com amostragem) e as instruções com "Restaurar
 * padrão" — compartilhado pelas features (Resumos de tarefas, Descritivo de versão de plugin).
 */
export function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }) {
    const errors = form.formState.errors;
    const provider = useWatch({ control: form.control, name: "provider" });
    const sampling = provider ? getAiProvider(provider).supportsSampling : false;
    return (_jsxs(_Fragment, { children: [_jsx(AnimatePresence, { initial: false, children: sampling && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2 }, className: "overflow-hidden", children: _jsxs("div", { className: FORM_GRID_WIDE, children: [_jsx(Field, { id: `${idPrefix}-temperature`, label: "Temperatura", error: errors.temperature?.message, children: _jsx(Controller, { control: form.control, name: "temperature", render: ({ field }) => _jsx(TemperatureInput, { id: `${idPrefix}-temperature`, value: field.value, onChange: field.onChange }) }) }), _jsx(Field, { id: `${idPrefix}-max-tokens`, label: "M\u00E1ximo de tokens na resposta", error: errors.maxOutputTokens?.message, children: _jsx(Controller, { control: form.control, name: "maxOutputTokens", render: ({ field }) => _jsx(Input, { id: `${idPrefix}-max-tokens`, type: "number", step: "256", min: 256, placeholder: "Padr\u00E3o do modelo", value: field.value ?? "", onChange: (event) => field.onChange(toNumberOrNull(event.target.value)) }) }) })] }) }, "sampling")) }), _jsxs(Field, { id: `${idPrefix}-instructions`, label: "Instru\u00E7\u00F5es (prompt de sistema)", error: errors.instructions?.message, children: [_jsx(Textarea, { id: `${idPrefix}-instructions`, rows: 7, className: "font-mono text-xs", ...form.register("instructions") }), _jsx("div", { className: "flex justify-end", children: _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => form.setValue("instructions", defaultInstructions, { shouldDirty: true, shouldValidate: true }), children: [_jsx(RotateCcw, { className: "h-3.5 w-3.5", "aria-hidden": true }), " Restaurar padr\u00E3o"] }) })] })] }));
}
