"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutTemplate, Sparkles } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../../react/runtime.js";
import { Button } from "../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card.js";
import { Input } from "../../../react/ui/input.js";
import { Label } from "../../../react/ui/label.js";
import { Skeleton } from "../../../react/ui/skeleton.js";
import { Switch } from "../../../react/ui/switch.js";
import { Textarea } from "../../../react/ui/textarea.js";
import { ProviderModelCard } from "../../ia/features/ai/components/shared/ProviderModelCard.js";
import { TemperatureInput } from "../../ia/features/ai/components/TemperatureInput.js";
import { useAiProviderStatuses } from "../../ia/features/ai/hooks/useAi.js";
import { LANDING_AI_AGENTS, landingAiAgentSettingsSchema } from "../editor-contract.js";
/**
 * Abas dos agentes da página de apresentação em Integrações › Agentes: ligar, provedor e modelo (com reservas),
 * amostragem e instruções extras. Lidas e gravadas pelas rotas `landing-agents/:tipo` (auditadas pelo core de IA).
 * A aba fica dentro do `<form>` do hub: sem `<form>` próprio (aninhado, o navegador enviava o formulário sozinho e
 * recarregava a página sem gravar; MON-4); Salvar chama o `handleSubmit` direto.
 */
/** Primeira mensagem de erro da validação (campos aninhados, como as reservas, inclusive). */
function firstErrorMessage(errors) {
    for (const value of Object.values(errors)) {
        if (!value || typeof value !== "object")
            continue;
        if ("message" in value && typeof value.message === "string" && value.message)
            return value.message;
        const nested = firstErrorMessage(value);
        if (nested)
            return nested;
    }
    return null;
}
const KEY = (kind) => ["landing-agents", kind];
const PATH = (kind) => `/integrations/landing-agents/${kind}`;
function AgentTab({ kind, onDirtyChange }) {
    const agent = LANDING_AI_AGENTS[kind];
    const client = useQueryClient();
    const ids = useId();
    const query = useQuery({ queryKey: KEY(kind), queryFn: async () => unwrapApi((await integrationsApi().get(PATH(kind))).data) });
    const { providers } = useAiProviderStatuses();
    const form = useForm({ resolver: zodResolver(landingAiAgentSettingsSchema), values: query.data?.settings });
    const dirty = form.formState.isDirty;
    useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
    const save = useMutation({
        mutationFn: async (values) => unwrapApi((await integrationsApi().put(PATH(kind), values)).data),
        onSuccess: (data) => {
            client.setQueryData(KEY(kind), data);
            form.reset(data.settings);
            toast.success(`${agent.label}: configuração salva`);
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível salvar a configuração.")),
    });
    // Trocar o provedor limpa o que depende dele (modelo, variante, agente do OpenCode e reservas).
    const changeProvider = (next) => {
        if (next === form.getValues("provider"))
            return;
        form.setValue("provider", next, { shouldDirty: true, shouldValidate: true });
        form.setValue("model", null, { shouldDirty: true, shouldValidate: true });
        form.setValue("variant", null, { shouldDirty: true });
        form.setValue("agent", null, { shouldDirty: true });
        form.setValue("fallbacks", [], { shouldDirty: true });
    };
    const submit = form.handleSubmit((values) => save.mutate(values), (errors) => toast.error(firstErrorMessage(errors) ?? "Revise os campos destacados."));
    if (query.isLoading)
        return _jsx(Skeleton, { className: "h-96 w-full" });
    if (query.isError || !query.data)
        return (_jsxs("div", { className: "flex flex-col items-start gap-2", children: [_jsxs("p", { className: "text-sm", children: ["N\u00E3o foi poss\u00EDvel carregar a configura\u00E7\u00E3o do ", agent.label, "."] }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => void query.refetch(), children: "Tentar novamente" })] }));
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: agent.label }), _jsxs(CardDescription, { children: [agent.role, "."] })] }), _jsxs(CardContent, { className: "flex flex-col gap-2", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Controller, { control: form.control, name: "enabled", render: ({ field }) => _jsx(Switch, { id: `${ids}-on`, checked: field.value, onCheckedChange: field.onChange }) }), _jsx(Label, { htmlFor: `${ids}-on`, children: "Ligado" })] }), _jsx("p", { className: `text-xs ${query.data.disponivel ? "text-muted-foreground" : "text-warning"}`, children: query.data.disponivel ? "Disponível no editor da página de apresentação." : query.data.motivo })] })] }), _jsx(ProviderModelCard, { form: form, providers: providers, onProviderChange: changeProvider, idPrefix: `landing-${kind}`, fallbacksName: "fallbacks" }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Gera\u00E7\u00E3o" }), _jsx(CardDescription, { children: "O formato da resposta e as regras do editor (tokens, sanitiza\u00E7\u00E3o, campos obrigat\u00F3rios) s\u00E3o acrescentados sozinhos." })] }), _jsxs(CardContent, { className: "grid gap-4 sm:grid-cols-2", children: [_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: `${ids}-temp`, children: "Temperatura" }), _jsx(Controller, { control: form.control, name: "temperature", render: ({ field }) => _jsx(TemperatureInput, { id: `${ids}-temp`, value: field.value, onChange: field.onChange }) })] }), _jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: `${ids}-max`, children: "M\u00E1ximo de tokens na resposta" }), _jsx(Controller, { control: form.control, name: "maxOutputTokens", render: ({ field }) => _jsx(Input, { id: `${ids}-max`, type: "number", min: 256, max: 64000, placeholder: "Padr\u00E3o do modelo", value: field.value ?? "", "aria-invalid": Boolean(form.formState.errors.maxOutputTokens), onChange: (event) => field.onChange(event.target.value ? Number(event.target.value) : null) }) }), form.formState.errors.maxOutputTokens && _jsx("p", { className: "text-xs text-destructive", children: form.formState.errors.maxOutputTokens.message })] }), _jsxs("div", { className: "flex flex-col gap-1.5 sm:col-span-2", children: [_jsx(Label, { htmlFor: `${ids}-inst`, children: "Instru\u00E7\u00F5es extras" }), _jsx(Textarea, { id: `${ids}-inst`, rows: 6, maxLength: 4000, placeholder: "Ex.: tom pr\u00F3ximo e profissional; nunca use superlativos.", "aria-invalid": Boolean(form.formState.errors.instrucoes), ...form.register("instrucoes") }), form.formState.errors.instrucoes && _jsx("p", { className: "text-xs text-destructive", children: form.formState.errors.instrucoes.message })] })] })] }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { type: "button", variant: "outline", disabled: !dirty || save.isPending, onClick: () => form.reset(query.data.settings), children: "Desfazer" }), _jsx(Button, { type: "button", disabled: !dirty || save.isPending, onClick: () => void submit(), children: "Salvar" })] })] }));
}
const BlockDesignerTab = (props) => _jsx(AgentTab, { ...props, kind: "bloco" });
const PageDesignerTab = (props) => _jsx(AgentTab, { ...props, kind: "pagina" });
/** Abas do hub "Agentes" para os dois agentes da página de apresentação. */
export function landingAiAgentTabs() {
    return [
        { id: "designer-de-bloco", label: LANDING_AI_AGENTS.bloco.label, icon: Sparkles, component: BlockDesignerTab },
        { id: "designer-da-pagina", label: LANDING_AI_AGENTS.pagina.label, icon: LayoutTemplate, component: PageDesignerTab },
    ];
}
