"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PlugZap } from "lucide-react";
import { isCardManagedField } from "../../../index.js";
import { FULL_CAPABILITIES, INTEGRATION_UNTESTED_MESSAGE } from "../../../core/dto.js";
import { formatLogTimestamp } from "../../../core/log-format.js";
import { Button } from "../../ui/button.js";
import { Card, CardDescription, CardHeaderWithActions, CardTitle } from "../../ui/card.js";
import { Skeleton } from "../../ui/skeleton.js";
import { ErrorState } from "../../feedback/ErrorState.js";
import { useIntegration } from "../../hooks/useIntegrations.js";
import { useIntegrationStatusLive } from "../../hooks/useIntegrationStatusLive.js";
import { clientDefinition, useIntegrationsRegistry } from "../../provider.js";
import { IntegrationStatusDot } from "../IntegrationBadges.js";
import { IntegrationTestDialog } from "../IntegrationTestDialog.js";
import { useHostedDebugTarget } from "./debug-toggle-context.js";
import { DetailActions } from "./DetailActions.js";
import { cardMotion } from "./draft.js";
import { PublicFieldsCard } from "./PublicFieldsCard.js";
import { SecretFieldsCard } from "./SecretFieldsCard.js";
import { useIntegrationDraft } from "./useIntegrationDraft.js";
/** Mesma estrutura do painel carregado: card de resumo, card de campos e rodapé. */
export function HostedIntegrationPanelSkeleton() {
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", role: "status", "aria-label": "Carregando integra\u00E7\u00E3o", children: [_jsx(Card, { children: _jsxs("div", { className: "space-y-2 p-6", children: [_jsx(Skeleton, { className: "h-5 w-56" }), _jsx(Skeleton, { className: "h-4 w-full max-w-md" })] }) }), _jsx(Card, { children: _jsxs("div", { className: "space-y-4 p-6", children: [_jsx(Skeleton, { className: "h-5 w-40" }), _jsx(Skeleton, { className: "h-9 w-full" })] }) })] }));
}
/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", os campos públicos e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração
 * (`useIntegrationDraft`). Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta
 * integração. Tem `<form>` próprio: não monte dentro de outro formulário.
 */
export function HostedIntegrationPanel({ id, onDirtyChange }) {
    const { data, isLoading, isError, refetch } = useIntegration(id);
    useIntegrationStatusLive([id]);
    if (isLoading)
        return _jsx(HostedIntegrationPanelSkeleton, {});
    if (isError || !data)
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a integra\u00E7\u00E3o", description: "Tente novamente.", onRetry: () => void refetch() });
    return _jsx(HostedIntegrationForm, { id: id, data: data, onDirtyChange: onDirtyChange });
}
function HostedIntegrationForm({ id, data, onDirtyChange }) {
    const registry = useIntegrationsRegistry();
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id));
    const capabilities = data.capabilities ?? FULL_CAPABILITIES;
    const readOnly = !capabilities.edit;
    const { draft, setDraft, dirty, pending, save, undo } = useIntegrationDraft(id, def, data);
    const [testing, setTesting] = useState(false);
    useHostedDebugTarget({ id, name: def.name, available: capabilities.logs });
    useEffect(() => {
        onDirtyChange?.(dirty);
    }, [dirty, onDirtyChange]);
    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const publicFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
    const testable = capabilities.test && data.testable !== false;
    return (_jsxs("form", { className: "flex min-w-0 flex-col gap-6", "aria-label": def.name, onSubmit: (event) => {
            event.preventDefault();
            if (dirty && !readOnly)
                void save();
        }, children: [_jsx(motion.div, { ...cardMotion, children: _jsx(Card, { children: _jsxs(CardHeaderWithActions, { actions: testable ? (_jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5 bg-transparent", onClick: () => setTesting(true), children: [_jsx(PlugZap, { className: "h-4 w-4", "aria-hidden": true }), "Testar conex\u00E3o"] })) : null, children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [def.name, _jsx(IntegrationStatusDot, { health: data.health })] }), _jsx(CardDescription, { children: def.description }), data.health.status === "untested" && _jsxs("p", { className: "text-xs text-muted-foreground", children: [INTEGRATION_UNTESTED_MESSAGE, "."] }), data.updatedAt && _jsxs("p", { className: "text-xs text-muted-foreground", children: ["\u00DAltima altera\u00E7\u00E3o em ", formatLogTimestamp(data.updatedAt).slice(0, 16)] })] }) }) }), publicFields.length > 0 && _jsx(PublicFieldsCard, { fields: publicFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: undo }), _jsx(IntegrationTestDialog, { integrationId: testing ? id : null, onOpenChange: (open) => !open && setTesting(false) })] }));
}
