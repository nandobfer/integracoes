"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlugZap } from "lucide-react";
import { isCardManagedField } from "../../../index.js";
import { FULL_CAPABILITIES, INTEGRATION_UNTESTED_MESSAGE } from "../../../core/dto.js";
import { formatLogTimestamp } from "../../../core/log-format.js";
import { Button } from "../../ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardHeaderWithActions, CardTitle } from "../../ui/card.js";
import { Skeleton } from "../../ui/skeleton.js";
import { ErrorState } from "../../feedback/ErrorState.js";
import { useIntegration } from "../../hooks/useIntegrations.js";
import { useIntegrationStatusLive } from "../../hooks/useIntegrationStatusLive.js";
import { clientDefinition, useIntegrationsRegistry } from "../../provider.js";
import { IntegrationStatusDot } from "../IntegrationBadges.js";
import { IntegrationTestDialog } from "../IntegrationTestDialog.js";
import { useHostedDebugTarget } from "./debug-toggle-context.js";
import { ApiDocsCard } from "./ApiDocsCard.js";
import { DETAIL_ACTIONS_CLASS, DetailActions } from "./DetailActions.js";
import { cardMotion, FIELD_GRID } from "./draft.js";
import { hasApiDocs } from "./EditorForm.js";
import { ExplorerPane } from "./ExplorerPane.js";
import { PublicFieldsCard } from "./PublicFieldsCard.js";
import { SecretFieldsCard } from "./SecretFieldsCard.js";
import { useIntegrationDraft } from "./useIntegrationDraft.js";
const formMotion = {
    initial: { opacity: 0, x: -24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
    transition: { duration: 0.22, ease: "easeOut" },
};
/** Cabeçalho de card (título e descrição) no skeleton. */
function SkeletonCardHeader() {
    return (_jsxs(CardHeader, { children: [_jsx(Skeleton, { className: "h-5 w-40" }), _jsx(Skeleton, { className: "h-4 w-full" })] }));
}
/**
 * Mesma estrutura do painel carregado: o resumo no leiaute responsivo do `CardHeaderWithActions` (o "Testar conexão"
 * desce para a própria linha em card estreito), a Documentação da API (quando a integração tem), os campos públicos e
 * o rodapé Desfazer/Salvar.
 */
export function HostedIntegrationPanelSkeleton({ apiDocs = true, fields = 1, actions = true }) {
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", role: "status", "aria-label": "Carregando integra\u00E7\u00E3o", children: [_jsx(Card, { children: _jsxs(CardHeaderWithActions, { actions: _jsx(Skeleton, { className: "h-8 w-36" }), children: [_jsx(Skeleton, { className: "h-5 w-56" }), _jsx(Skeleton, { className: "h-4 w-full" }), _jsx(Skeleton, { className: "h-3 w-40" })] }) }), apiDocs && (_jsxs(Card, { children: [_jsx(SkeletonCardHeader, {}), _jsxs(CardContent, { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-4 w-48" }), _jsx(Skeleton, { className: "h-9 w-full" })] })] })), fields > 0 && (_jsxs(Card, { children: [_jsx(SkeletonCardHeader, {}), _jsx(CardContent, { className: FIELD_GRID, children: Array.from({ length: fields }, (_, index) => (_jsxs("div", { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-4 w-32" }), _jsx(Skeleton, { className: "h-9 w-full" }), _jsx(Skeleton, { className: "h-3 w-48" })] }, index))) })] })), actions && (_jsxs("div", { className: DETAIL_ACTIONS_CLASS, children: [_jsx(Skeleton, { className: "h-9 w-28" }), _jsx(Skeleton, { className: "h-9 w-24" })] }))] }));
}
/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", a Documentação da API (URL do Swagger e explorador, que substitui o formulário na aba), os campos públicos
 * e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração (`useIntegrationDraft`).
 * Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta integração. Tem `<form>`
 * próprio: não monte dentro de outro formulário.
 */
export function HostedIntegrationPanel({ id, onDirtyChange, onPendingChange }) {
    const registry = useIntegrationsRegistry();
    const { data, isLoading, isError, refetch } = useIntegration(id);
    useIntegrationStatusLive([id]);
    if (isLoading) {
        const known = registry.get(id);
        return _jsx(HostedIntegrationPanelSkeleton, { apiDocs: known ? hasApiDocs(known) : true, fields: known ? Math.max(visiblePublicFields(known).length, 1) : 1 });
    }
    if (isError || !data)
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a integra\u00E7\u00E3o", description: "Tente novamente.", onRetry: () => void refetch() });
    return _jsx(HostedIntegrationForm, { id: id, data: data, onDirtyChange: onDirtyChange, onPendingChange: onPendingChange });
}
const visiblePublicFields = (def) => def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
function HostedIntegrationForm({ id, data, onDirtyChange, onPendingChange }) {
    const registry = useIntegrationsRegistry();
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id));
    const capabilities = data.capabilities ?? FULL_CAPABILITIES;
    const readOnly = !capabilities.edit;
    const { draft, setDraft, dirty, pending, save, undo } = useIntegrationDraft(id, def, data);
    const [testing, setTesting] = useState(false);
    const [exploring, setExploring] = useState(false);
    useHostedDebugTarget({ id, name: def.name, available: capabilities.logs });
    useEffect(() => {
        onDirtyChange?.(dirty);
    }, [dirty, onDirtyChange]);
    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
    useEffect(() => {
        onPendingChange?.(pending);
    }, [pending, onPendingChange]);
    useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const publicFields = visiblePublicFields(def);
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
    const testable = capabilities.test && data.testable !== false;
    return (_jsx(AnimatePresence, { mode: "wait", initial: false, children: exploring && data.swaggerUrl ? (_jsx(ExplorerPane, { id: id, integrationName: def.name, swaggerUrl: data.swaggerUrl, onBack: () => setExploring(false) }, "explorer")) : (_jsxs(motion.form, { ...formMotion, className: "flex min-w-0 flex-col gap-6", "aria-label": def.name, onSubmit: (event) => {
                event.preventDefault();
                if (dirty && !readOnly)
                    void save();
            }, children: [_jsx(motion.div, { ...cardMotion, children: _jsx(Card, { children: _jsxs(CardHeaderWithActions, { actions: testable ? (_jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5 bg-transparent", onClick: () => setTesting(true), children: [_jsx(PlugZap, { className: "h-4 w-4", "aria-hidden": true }), "Testar conex\u00E3o"] })) : null, children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [def.name, _jsx(IntegrationStatusDot, { health: data.health })] }), _jsx(CardDescription, { children: def.description }), data.health.status === "untested" && _jsxs("p", { className: "text-xs text-muted-foreground", children: [INTEGRATION_UNTESTED_MESSAGE, "."] }), data.updatedAt && _jsxs("p", { className: "text-xs text-muted-foreground", children: ["\u00DAltima altera\u00E7\u00E3o em ", formatLogTimestamp(data.updatedAt).slice(0, 16)] })] }) }) }), hasApiDocs(def) && _jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: dirty, readOnly: readOnly, canExplore: capabilities.explore, onExplore: () => setExploring(true) }), publicFields.length > 0 && _jsx(PublicFieldsCard, { fields: publicFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: undo }), _jsx(IntegrationTestDialog, { integrationId: testing ? id : null, onOpenChange: (open) => !open && setTesting(false) })] }, "form")) }));
}
