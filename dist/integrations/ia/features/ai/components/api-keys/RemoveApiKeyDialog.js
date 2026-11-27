"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { aiAppName } from "../../../../config.js";
import { Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../../../../../../react/ui/alert-dialog.js";
import { useRemoveAiApiKey } from "../../hooks/useAiApiKeys.js";
/** Texto da confirmação: a principal (só removível quando é a única) deixa o provedor "Não configurado"; outra em uso sai do rodízio. */
export function removeApiKeyMessage(apiKey, providerName) {
    const history = "O consumo já medido com esta chave continua no filtro \"Chaves removidas\".";
    if (apiKey.primary)
        return `Esta é a única chave e está em uso: o ${providerName} fica "Não configurado" e as features que dependem dele ficam indisponíveis até você adicionar outra chave.`;
    if (apiKey.active)
        return `A chave sai do rodízio e o segredo é apagado do ${aiAppName()}; as outras chaves em uso continuam atendendo o ${providerName}. ${history}`;
    return `O segredo é apagado do ${aiAppName()}. ${history}`;
}
export function RemoveApiKeyDialog({ provider, providerName, apiKey, open, onOpenChange }) {
    const remove = useRemoveAiApiKey(provider);
    return (_jsx(AlertDialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsxs(AlertDialogTitle, { children: ["Remover a chave \"", apiKey.name, "\"?"] }), _jsx(AlertDialogDescription, { children: removeApiKeyMessage(apiKey, providerName) })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsxs(AlertDialogAction, { className: "bg-destructive text-destructive-foreground hover:bg-destructive/90", disabled: remove.isPending, onClick: (event) => {
                                event.preventDefault();
                                remove.mutate(apiKey.id, { onSuccess: () => onOpenChange(false) });
                            }, children: [remove.isPending && _jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }), "Remover"] })] })] }) }));
}
