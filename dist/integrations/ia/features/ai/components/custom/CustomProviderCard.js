"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useRouter } from "next/navigation.js";
import { Loader2, Pencil, Plug, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../../../../../../react/ui/alert-dialog.js";
import { Button } from "../../../../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../../react/ui/skeleton.js";
import { useIntegrationsRegistry } from "../../../../../../react/provider.js";
import { useAiCustomProviders, useDeleteAiCustomProvider } from "../../hooks/useAiCustomProviders.js";
import { CustomProviderDialog } from "./CustomProviderDialog.js";
/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir (pede confirmação; o histórico de consumo continua no painel).
 */
export function CustomProviderCard({ providerId }) {
    const registry = useIntegrationsRegistry();
    const router = useRouter();
    const { data, isLoading } = useAiCustomProviders();
    const provider = data?.find((item) => item.providerId === providerId) ?? null;
    const remove = useDeleteAiCustomProvider(provider?.slug ?? "");
    const [editing, setEditing] = useState(false);
    const [confirming, setConfirming] = useState(false);
    if (isLoading)
        return _jsx(Skeleton, { className: "h-32 w-full", "data-slot": "custom-provider-skeleton" });
    if (!provider)
        return null;
    return (_jsxs(Card, { "data-slot": "custom-provider-card", children: [_jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [_jsxs("div", { className: "min-w-0 space-y-1.5", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(Plug, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Provedor customizado"] }), _jsxs(CardDescription, { className: "break-all", children: ["OpenAI compatible em ", provider.baseUrl] })] }), _jsxs("div", { className: "flex shrink-0 gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => setEditing(true), children: [_jsx(Pencil, { className: "h-4 w-4", "aria-hidden": true }), "Editar"] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent text-destructive", onClick: () => setConfirming(true), children: [_jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }), "Excluir"] })] })] }), _jsx(CardContent, { className: "text-sm text-muted-foreground", children: provider.manualModels.length === 0
                    ? "Nenhum modelo cadastrado à mão: a lista vem de /models."
                    : `${provider.manualModels.length} modelo(s) cadastrado(s) à mão: ${provider.manualModels.map((model) => model.label || model.id).join(", ")}` }), _jsx(CustomProviderDialog, { target: provider, open: editing, onOpenChange: setEditing }), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsxs(AlertDialogTitle, { children: ["Excluir \u201C", provider.name, "\u201D?"] }), _jsx(AlertDialogDescription, { children: "O cadastro, a configura\u00E7\u00E3o e as chaves de API deste provedor s\u00E3o apagados. O hist\u00F3rico de consumo continua no painel. Features e agentes que usam este provedor deixam de gerar at\u00E9 voc\u00EA escolher outro." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { disabled: remove.isPending, children: "Cancelar" }), _jsxs(AlertDialogAction, { disabled: remove.isPending, onClick: (event) => {
                                        event.preventDefault();
                                        void remove.mutateAsync().then(() => {
                                            setConfirming(false);
                                            router.push(registry.path("ai"));
                                        }, () => undefined);
                                    }, children: [remove.isPending && _jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }), "Excluir"] })] })] }) })] }));
}
