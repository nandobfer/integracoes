"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { motion } from "framer-motion";
import { Receipt, RefreshCcw, Star } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { ActiveItemRow } from "../../../../../../react/list/ActiveItemRow.js";
import { InlineRenameField } from "../../../../../../react/list/InlineRenameField.js";
import { Badge } from "../../../../../../react/ui/badge.js";
import { Button } from "../../../../../../react/ui/button.js";
import { renameAiApiKeySchema } from "../../api-keys.js";
import { useMakePrimaryAiApiKey, useToggleAiApiKey, useUpdateAiApiKey } from "../../hooks/useAiApiKeys.js";
import { RemoveApiKeyDialog } from "./RemoveApiKeyDialog.js";
import { billingSummary } from "../../../ai-billing/schemas.js";
export const PRIMARY_KEY_RULE_MESSAGE = "Esta é a chave principal: torne outra chave principal antes";
/**
 * Uma chave de API (OPE-179): o clique no card põe ou tira a chave do rodízio; a principal tem o selo
 * "Principal" e não sai de uso; as demais têm "Tornar principal". Substituir o segredo, renomear (inline)
 * e remover (com confirmação) seguem como antes.
 */
export function ApiKeyItem({ provider, providerName, apiKey, hasOthers, onReplaceSecret, onEditBilling }) {
    const toggle = useToggleAiApiKey(provider);
    const makePrimary = useMakePrimaryAiApiKey(provider);
    const rename = useUpdateAiApiKey(provider, "Chave renomeada");
    const [renaming, setRenaming] = useState(false);
    const [removing, setRemoving] = useState(false);
    const pending = toggle.isPending || makePrimary.isPending;
    const requestRemove = () => {
        if (apiKey.primary && hasOthers) {
            toast.error(`${PRIMARY_KEY_RULE_MESSAGE} de removê-la`);
            return;
        }
        setRemoving(true);
    };
    const deactivate = () => {
        if (apiKey.primary) {
            toast.error(`${PRIMARY_KEY_RULE_MESSAGE} de tirá-la de uso`);
            return;
        }
        toggle.mutate({ id: apiKey.id, selected: false });
    };
    return (_jsx(ActiveItemRow, { label: apiKey.name, sublabel: _jsxs("span", { className: "flex flex-col gap-0.5", children: [_jsx("span", { children: `Segredo definido · criada em ${format(new Date(apiKey.createdAt), "dd/MM/yyyy", { locale: ptBR })}` }), onEditBilling ? (_jsx("span", { "data-slot": "billing-summary", className: "text-foreground/80", children: billingSummary(apiKey.billing ?? { mode: "usage" }) })) : null, onEditBilling
                    ? (apiKey.billingNotices ?? []).map((notice) => (_jsx("span", { "data-slot": "billing-notice", children: notice }, notice)))
                    : null] }), active: apiKey.active, activateLabel: `Usar a chave ${apiKey.name}`, deactivateLabel: `Tirar a chave ${apiKey.name} de uso`, activateDisabled: pending, onActivate: () => toggle.mutate({ id: apiKey.id, selected: true }), onDeactivate: deactivate, onRename: () => setRenaming(true), onRemove: requestRemove, badges: apiKey.primary ? (_jsx(motion.span, { className: "flex shrink-0", initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.18 }, children: _jsxs(Badge, { variant: "outline", className: "h-4 gap-0.5 border-primary/60 px-1.5 py-0 text-[10px] leading-none text-primary", children: [_jsx(Star, { className: "h-2.5 w-2.5 fill-current", "aria-hidden": true }), "Principal"] }) }, "primary")) : null, actions: _jsxs(_Fragment, { children: [!apiKey.primary ? (_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Tornar ${apiKey.name} a chave principal`, title: "Tornar principal", disabled: pending, onClick: () => makePrimary.mutate(apiKey.id), children: _jsx(Star, { className: "h-4 w-4", "aria-hidden": true }) })) : null, onEditBilling ? (_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Plano de cobrança de ${apiKey.name}`, title: "Plano de cobran\u00E7a", onClick: () => onEditBilling(apiKey), children: _jsx(Receipt, { className: "h-4 w-4", "aria-hidden": true }) })) : null, _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Substituir o segredo de ${apiKey.name}`, title: "Substituir segredo", onClick: () => onReplaceSecret(apiKey), children: _jsx(RefreshCcw, { className: "h-4 w-4", "aria-hidden": true }) })] }), editing: renaming ? (_jsx(InlineRenameField, { defaultValue: apiKey.name, label: "Nome da chave", schema: renameAiApiKeySchema.shape.name, pending: rename.isPending, onSave: (name) => rename.mutateAsync({ id: apiKey.id, input: { name } }).then(() => true, () => false), onCancel: () => setRenaming(false) })) : null, children: _jsx(RemoveApiKeyDialog, { provider: provider, providerName: providerName, apiKey: apiKey, open: removing, onOpenChange: setRemoving }) }));
}
