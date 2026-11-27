"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { aiAppName, aiKeyRingNote } from "../../../../config.js";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Info, KeyRound, Plus } from "lucide-react";
import { ACTIVE_ITEM_ROW_SKELETON_CLASS } from "../../../../../../react/list/ActiveItemRow.js";
import { Button } from "../../../../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../../react/ui/skeleton.js";
import { EmptyState } from "../../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../../../react/runtime.js";
import { hasKeyBilling } from "../../api-keys.js";
import { useAiApiKeys, useAiApiKeysRealtime } from "../../hooks/useAiApiKeys.js";
import { ApiKeyBillingDialog } from "./ApiKeyBillingDialog.js";
import { ApiKeyFormDialog } from "./ApiKeyFormDialog.js";
import { ApiKeyItem } from "./ApiKeyItem.js";
/**
 * Chaves de API nomeadas do provedor (aba Configuração, OPE-155/OPE-179): várias chaves, **várias em uso**
 * (rodízio por geração, com troca para a próxima quando uma falha) e **uma principal** (Engramind e
 * teste do provedor). Sem chave em uso o provedor fica "Não configurado". O segredo nunca é exibido.
 */
export function ApiKeysCard({ provider, providerName }) {
    const keys = useAiApiKeys(provider);
    useAiApiKeysRealtime(provider);
    const [dialog, setDialog] = useState({ open: false, target: null });
    const [billing, setBilling] = useState({ open: false, target: null });
    const rows = keys.data ?? [];
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [_jsxs("div", { className: "space-y-1.5", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(KeyRound, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Chaves de API"] }), _jsxs(CardDescription, { children: ["Cadastre v\u00E1rias chaves com nome e clique para p\u00F4r ou tirar cada uma de uso. Com mais de uma em uso, o ", aiAppName(), " reveza as chaves a cada gera\u00E7\u00E3o e, se uma falhar (recusada, sem saldo ou no limite), tenta a pr\u00F3xima. O segredo nunca \u00E9 exibido."] }), aiKeyRingNote(provider) ? (_jsxs("p", { className: "flex items-start gap-1.5 text-xs text-muted-foreground", "data-slot": "key-ring-note", children: [_jsx(Info, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary", "aria-hidden": true }), aiKeyRingNote(provider)] })) : null] }), _jsxs(Button, { type: "button", size: "sm", className: "gap-1.5", onClick: () => setDialog({ open: true, target: null }), children: [_jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }), "Adicionar chave"] })] }), _jsx(CardContent, { children: keys.isLoading ? (_jsxs("div", { className: "space-y-2", role: "status", "aria-label": "Carregando chaves de API", children: [_jsx(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS }), _jsx(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS })] })) : keys.isError ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar as chaves", description: apiErrorMessage(keys.error, "Tente novamente."), onRetry: () => void keys.refetch() })) : rows.length === 0 ? (_jsx(EmptyState, { icon: KeyRound, title: "Nenhuma chave de API", description: `Sem chave em uso o ${providerName} fica "Não configurado".`, actionLabel: "Adicionar chave", onAction: () => setDialog({ open: true, target: null }) })) : (_jsx("ul", { className: "space-y-2", "aria-label": `Chaves de API do ${providerName}`, children: _jsx(AnimatePresence, { initial: false, children: rows.map((apiKey) => (_jsx(ApiKeyItem, { provider: provider, providerName: providerName, apiKey: apiKey, hasOthers: rows.length > 1, onReplaceSecret: (target) => setDialog({ open: true, target }), onEditBilling: hasKeyBilling(provider) ? (target) => setBilling({ open: true, target }) : undefined }, apiKey.id))) }) })) }), _jsx(ApiKeyFormDialog, { provider: provider, providerName: providerName, target: dialog.target, open: dialog.open, onOpenChange: (open) => setDialog((current) => ({ ...current, open })) }, dialog.target?.id ?? "new"), hasKeyBilling(provider) ? _jsx(ApiKeyBillingDialog, { provider: provider, target: billing.target, open: billing.open, onOpenChange: (open) => setBilling((current) => ({ ...current, open })) }) : null] }));
}
