"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import Link from "next/link.js";
import { useRouter } from "next/navigation.js";
import { AlertTriangle, Loader2, Pencil, Plug, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../../../../../../react/ui/alert-dialog.js";
import { Button } from "../../../../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../../react/ui/skeleton.js";
import { useIntegrationsRegistry } from "../../../../../../react/provider.js";
import { AI_PROVIDERS_HUB_ID } from "../../../../constants.js";
import { useAiCustomProviderUsages, useAiCustomProviders, useDeleteAiCustomProvider } from "../../hooks/useAiCustomProviders.js";
import { CustomProviderDialog } from "./CustomProviderDialog.js";
/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir. A confirmação lista onde o provedor é usado e permite excluir mesmo assim (decisão D4 da OPE-230): as
 * configurações guardam o valor e mostram "Provedor removido" até serem trocadas. O histórico de consumo continua.
 */
export function CustomProviderCard({ providerId }) {
    const registry = useIntegrationsRegistry();
    const router = useRouter();
    const { data, isLoading } = useAiCustomProviders();
    const provider = data?.find((item) => item.providerId === providerId) ?? null;
    const remove = useDeleteAiCustomProvider(provider?.slug ?? "");
    const [editing, setEditing] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const usages = useAiCustomProviderUsages(provider?.slug ?? "", confirming);
    if (isLoading)
        return _jsx(Skeleton, { className: "h-32 w-full", "data-slot": "custom-provider-skeleton" });
    if (!provider)
        return null;
    return (_jsxs(Card, { "data-slot": "custom-provider-card", children: [_jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [_jsxs("div", { className: "min-w-0 space-y-1.5", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(Plug, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Provedor customizado"] }), _jsxs(CardDescription, { className: "break-all", children: ["OpenAI compatible em ", provider.baseUrl] })] }), _jsxs("div", { className: "flex shrink-0 gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => setEditing(true), children: [_jsx(Pencil, { className: "h-4 w-4", "aria-hidden": true }), "Editar"] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent text-destructive", onClick: () => setConfirming(true), children: [_jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }), "Excluir"] })] })] }), _jsx(CardContent, { className: "text-sm text-muted-foreground", children: provider.manualModels.length === 0
                    ? "Nenhum modelo cadastrado à mão: a lista vem de /models."
                    : `${provider.manualModels.length} modelo(s) cadastrado(s) à mão: ${provider.manualModels.map((model) => model.label || model.id).join(", ")}` }), _jsx(CustomProviderDialog, { target: provider, open: editing, onOpenChange: setEditing }), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsxs(AlertDialogTitle, { children: ["Excluir \u201C", provider.name, "\u201D?"] }), _jsx(AlertDialogDescription, { children: "O cadastro, a configura\u00E7\u00E3o e as chaves de API deste provedor s\u00E3o apagados. O hist\u00F3rico de consumo continua no painel. Features e agentes que usam este provedor deixam de gerar at\u00E9 voc\u00EA escolher outro." })] }), _jsx("div", { className: "space-y-2 text-sm", "data-slot": "custom-provider-usages", children: usages.isLoading ? (_jsx(Skeleton, { className: "h-10 w-full" })) : usages.isError ? (
                            // D4 (OPE-230): sem a lista de usos a exclusão fica bloqueada até a consulta dar certo.
                            _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx("p", { className: "text-muted-foreground", children: "N\u00E3o foi poss\u00EDvel conferir onde o provedor \u00E9 usado. Tente de novo para poder excluir." }), _jsxs(Button, { type: "button", variant: "outline", size: "sm", disabled: usages.isFetching, onClick: () => void usages.refetch(), children: [usages.isFetching && _jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }), "Tentar novamente"] })] })) : usages.data && usages.data.length > 0 ? (_jsxs(_Fragment, { children: [_jsxs("p", { className: "flex items-center gap-1.5 font-medium text-foreground", children: [_jsx(AlertTriangle, { className: "h-4 w-4 text-warning", "aria-hidden": true }), "Em uso em ", usages.data.length, " lugar(es):"] }), _jsx("ul", { className: "max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-muted-foreground", children: usages.data.map((usage, index) => (_jsx("li", { children: usage.href ? (_jsx(Link, { href: usage.href, className: "underline-offset-2 hover:text-foreground hover:underline", children: usage.label })) : (usage.label) }, `${usage.label}-${index}`))) })] })) : (_jsx("p", { className: "text-muted-foreground", children: "Nenhuma feature ou agente usa este provedor." })) }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { disabled: remove.isPending, children: "Cancelar" }), _jsxs(AlertDialogAction, { disabled: remove.isPending || usages.isLoading || usages.isError || !usages.data, onClick: (event) => {
                                        event.preventDefault();
                                        void remove.mutateAsync().then(() => {
                                            setConfirming(false);
                                            router.push(registry.path(AI_PROVIDERS_HUB_ID));
                                        }, () => undefined);
                                    }, children: [remove.isPending && _jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }), "Excluir"] })] })] }) })] }));
}
