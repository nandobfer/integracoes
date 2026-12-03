"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../../../react/ui/dialog.js";
import { Field } from "../../../../../../react/ui/field.js";
import { Input } from "../../../../../../react/ui/input.js";
import { customProviderFormSchema, DEFAULT_AI_CUSTOM_END_USER_ID, parseExtraBodyText } from "../../../../custom/pure.js";
import { useCreateAiCustomProvider, useUpdateAiCustomProvider } from "../../hooks/useAiCustomProviders.js";
import { CustomProviderRequestFields } from "./CustomProviderRequestFields.js";
const EMPTY = { name: "", baseUrl: "", manualModels: [], endUserId: { ...DEFAULT_AI_CUSTOM_END_USER_ID }, extraBodyText: "" };
function valuesOf(target) {
    return {
        name: target.name,
        baseUrl: target.baseUrl,
        manualModels: target.manualModels.map((model) => ({ ...model })),
        endUserId: { ...target.endUserId },
        extraBodyText: target.extraBody ? JSON.stringify(target.extraBody, null, 2) : "",
    };
}
const price = (value) => (value === "" || value === null || value === undefined || Number.isNaN(value) ? undefined : Number(value));
/**
 * Adicionar ou editar um provedor customizado OpenAI compatible: nome, URL base (com `/v1` quando o
 * servidor usa) e modelos cadastrados à mão (para servidores sem `GET /models`), cada um com preço
 * opcional em US$ por 1M de tokens, e o corpo da requisição (identificador do usuário final e parâmetros extras). Sem
 * `<form>`: o diálogo é filho do formulário da página.
 */
export function CustomProviderDialog({ target, open, onOpenChange }) {
    const editing = target !== null;
    const create = useCreateAiCustomProvider();
    const update = useUpdateAiCustomProvider(target?.slug ?? "");
    const pending = create.isPending || update.isPending;
    const form = useForm({
        resolver: zodResolver(customProviderFormSchema),
        mode: "onChange",
        defaultValues: EMPTY,
    });
    const models = useFieldArray({ control: form.control, name: "manualModels" });
    const { errors } = form.formState;
    useEffect(() => {
        if (!open)
            return;
        form.reset(target ? valuesOf(target) : EMPTY);
    }, [open, target, form]);
    const submit = form.handleSubmit(async (values) => {
        // O schema do formulário já validou o texto; aqui ele só vira o objeto da API.
        const extra = parseExtraBodyText(values.extraBodyText);
        const input = {
            name: values.name,
            baseUrl: values.baseUrl,
            manualModels: values.manualModels.map((model) => ({ id: model.id, ...(model.label ? { label: model.label } : {}), inputUsdPerM: price(model.inputUsdPerM), outputUsdPerM: price(model.outputUsdPerM) })),
            endUserId: values.endUserId,
            extraBody: extra.ok ? extra.value : null,
        };
        const done = editing ? await update.mutateAsync(input).then(() => true, () => false) : await create.mutateAsync(input).then(() => true, () => false);
        if (done)
            onOpenChange(false);
    });
    const onKeyDown = (event) => {
        if (event.key !== "Enter" || event.target.tagName === "TEXTAREA")
            return;
        event.preventDefault();
        event.stopPropagation();
        void submit();
    };
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "sm:max-w-2xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: editing ? `Editar “${target.name}”` : "Adicionar provedor customizado" }), _jsxs(DialogDescription, { children: ["Qualquer servidor compat\u00EDvel com a API da OpenAI (Chat Completions). A lista de modelos vem de ", _jsxs("code", { children: ["GET ", "{URL base}", "/models"] }), "; cadastre \u00E0 m\u00E3o os modelos que o servidor n\u00E3o lista. As chaves de API ficam na p\u00E1gina do provedor."] })] }), _jsxs("div", { className: "max-h-[60vh] space-y-4 overflow-y-auto pr-1", onKeyDown: onKeyDown, children: [_jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [_jsx(Field, { id: "custom-provider-name", label: "Nome *", error: errors.name?.message, children: _jsx(Input, { id: "custom-provider-name", placeholder: "Ex.: OpenRouter", autoFocus: true, ...form.register("name") }) }), _jsx(Field, { id: "custom-provider-url", label: "URL base *", error: errors.baseUrl?.message, children: _jsx(Input, { id: "custom-provider-url", placeholder: "https://api.exemplo.com/v1", spellCheck: false, ...form.register("baseUrl") }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold", children: "Modelos cadastrados \u00E0 m\u00E3o" }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Pre\u00E7os opcionais em US$ por 1M de tokens; sem pre\u00E7o, o consumo mostra s\u00F3 os tokens." })] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => models.append({ id: "" }), children: [_jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }), "Adicionar modelo"] })] }), _jsx("ul", { className: "space-y-2", children: _jsx(AnimatePresence, { initial: false, children: models.fields.map((field, index) => (_jsxs(motion.li, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.18 }, className: "grid items-end gap-2 rounded-md border p-2 sm:grid-cols-[2fr_2fr_1fr_1fr_auto]", "data-slot": "custom-model-row", children: [_jsx(Field, { id: `custom-model-id-${index}`, label: "Id do modelo *", error: errors.manualModels?.[index]?.id?.message, children: _jsx(Input, { id: `custom-model-id-${index}`, placeholder: "ex.: llama-3.1-70b", spellCheck: false, ...form.register(`manualModels.${index}.id`) }) }), _jsx(Field, { id: `custom-model-label-${index}`, label: "R\u00F3tulo", children: _jsx(Input, { id: `custom-model-label-${index}`, placeholder: "Opcional", ...form.register(`manualModels.${index}.label`) }) }), _jsx(Field, { id: `custom-model-in-${index}`, label: "Entrada (US$)", error: errors.manualModels?.[index]?.inputUsdPerM?.message, children: _jsx(Input, { id: `custom-model-in-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.inputUsdPerM`, { setValueAs: price }) }) }), _jsx(Field, { id: `custom-model-out-${index}`, label: "Sa\u00EDda (US$)", error: errors.manualModels?.[index]?.outputUsdPerM?.message, children: _jsx(Input, { id: `custom-model-out-${index}`, type: "number", step: "any", min: 0, ...form.register(`manualModels.${index}.outputUsdPerM`, { setValueAs: price }) }) }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": `Remover o modelo ${index + 1}`, onClick: () => models.remove(index), children: _jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })] }, field.id))) }) }), models.fields.length === 0 && _jsx("p", { className: "text-xs text-muted-foreground", children: "Nenhum modelo manual: valem os modelos de /models." })] }), _jsx(CustomProviderRequestFields, { control: form.control, register: form.register, errors: errors })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: pending, children: "Cancelar" }), _jsxs(Button, { type: "button", className: "gap-1.5", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [pending && _jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }), editing ? "Salvar" : "Adicionar"] })] })] }) }));
}
