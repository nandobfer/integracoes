"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlugZap } from "lucide-react";
import { isCardManagedField, SWAGGER_URL_DESCRIPTION } from "../../../index.js";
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
import { PUBLIC_FIELDS_DESCRIPTION, PublicFieldsCard } from "./PublicFieldsCard.js";
import { Label } from "../../ui/label.js";
import { SecretFieldsCard } from "./SecretFieldsCard.js";
import { useIntegrationDraft } from "./useIntegrationDraft.js";
const formMotion = {
    initial: { opacity: 0, x: -24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
    transition: { duration: 0.22, ease: "easeOut" },
};
const SKELETON_FILL = "pointer-events-none absolute inset-0 animate-pulse rounded-md bg-muted";
/**
 * Texto do skeleton: o mesmo texto do painel, invisível, sob o bloco pulsante. Ocupa as mesmas linhas em qualquer
 * largura (quebra igual à do conteúdo carregado), então nada pula quando os dados chegam.
 */
function SkeletonText({ text }) {
    return (_jsxs(_Fragment, { children: [_jsx("span", { className: "invisible", children: text }), _jsx("span", { "aria-hidden": true, className: SKELETON_FILL })] }));
}
/** Bloco do skeleton com a altura de um controle (campo, botão). */
function SkeletonBlock({ className }) {
    return _jsx(Skeleton, { className: className });
}
/** Mesmo texto das descrições do card "Documentação da API" sem autenticação automática e do Última alteração. */
const API_DOCS_DESCRIPTION = "Sem autenticação automática: o explorador chama a API sem credenciais.";
const UPDATED_AT_SAMPLE = "Última alteração em 00/00/0000 00:00";
/** Linha do resumo sem configuração salva (valores padrão): curta, cabe numa linha como a da data. */
const NEVER_SAVED_TEXT = "Usando os valores padrão";
/**
 * Mesma estrutura e os mesmos textos (invisíveis) do painel carregado: o resumo no leiaute responsivo do
 * `CardHeaderWithActions` (o "Testar conexão" desce para a própria linha em card estreito), a Documentação da API
 * (rótulo, linha da URL com o Explorar e o texto de ajuda), os campos públicos (rótulo, campo e descrição de cada um)
 * e o rodapé Desfazer/Salvar. Sem a definição, um campo genérico.
 */
export function HostedIntegrationPanelSkeleton({ def, actions = true }) {
    const fields = def ? visiblePublicFields(def) : [];
    const apiDocs = def ? hasApiDocs(def) : true;
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", role: "status", "aria-label": "Carregando integra\u00E7\u00E3o", children: [_jsx(Card, { children: _jsxs(CardHeaderWithActions, { actions: _jsx(SkeletonBlock, { className: "h-8 w-40" }), children: [_jsx(CardTitle, { className: "relative flex items-center gap-2 text-base", children: _jsx(SkeletonText, { text: def?.name ?? "Integração" }) }), _jsx(CardDescription, { className: "relative", children: _jsx(SkeletonText, { text: def?.description ?? "Carregando a integração" }) }), _jsx("p", { className: "relative text-xs text-muted-foreground", children: _jsx(SkeletonText, { text: UPDATED_AT_SAMPLE }) })] }) }), apiDocs && (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "relative text-base", children: _jsx(SkeletonText, { text: "Documenta\u00E7\u00E3o da API" }) }), _jsx(CardDescription, { className: "relative", children: _jsx(SkeletonText, { text: API_DOCS_DESCRIPTION }) })] }), _jsx(CardContent, { children: _jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { className: "relative flex items-center gap-1.5", children: _jsx(SkeletonText, { text: "Documenta\u00E7\u00E3o Swagger (OpenAPI)" }) }), _jsxs("div", { className: "flex gap-2", children: [_jsx(SkeletonBlock, { className: "h-9 min-w-0 flex-1" }), _jsx(SkeletonBlock, { className: "h-9 w-28 shrink-0" })] }), _jsx("p", { className: "relative text-xs text-muted-foreground", children: _jsx(SkeletonText, { text: SWAGGER_URL_DESCRIPTION }) })] }) })] })), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "relative text-base", children: _jsx(SkeletonText, { text: "Campos p\u00FAblicos" }) }), _jsx(CardDescription, { className: "relative", children: _jsx(SkeletonText, { text: PUBLIC_FIELDS_DESCRIPTION }) })] }), _jsx(CardContent, { className: FIELD_GRID, children: (fields.length > 0 ? fields : [{ key: "campo", label: "Campo", description: undefined, required: false }]).map((field) => (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { className: "relative", children: _jsx(SkeletonText, { text: `${field.label}${field.required ? " *" : ""}` }) }), _jsx(SkeletonBlock, { className: "h-9 w-full" }), field.description && (_jsx("p", { className: "relative text-xs text-muted-foreground", children: _jsx(SkeletonText, { text: field.description }) }))] }, field.key))) })] }), actions && (_jsxs("div", { className: DETAIL_ACTIONS_CLASS, children: [_jsx(SkeletonBlock, { className: "h-9 w-28" }), _jsx(SkeletonBlock, { className: "h-9 w-24" })] }))] }));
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
        return _jsx(HostedIntegrationPanelSkeleton, { def: registry.get(id) });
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
    useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
    // A página fica sabendo da gravação no próprio envio (síncrono), não depois da notificação da mutação: uma troca de
    // aba (ou um descarte já aberto) que chegue nesse intervalo também espera.
    const saving = useRef(false);
    const submit = async () => {
        if (saving.current)
            return;
        saving.current = true;
        onPendingChange?.(true);
        try {
            await save();
        }
        finally {
            saving.current = false;
            onPendingChange?.(false);
        }
    };
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const publicFields = visiblePublicFields(def);
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
    const testable = capabilities.test && data.testable !== false;
    return (_jsx(AnimatePresence, { mode: "wait", initial: false, children: exploring && data.swaggerUrl ? (_jsx(ExplorerPane, { id: id, integrationName: def.name, swaggerUrl: data.swaggerUrl, onBack: () => setExploring(false) }, "explorer")) : (_jsxs(motion.form, { ...formMotion, className: "flex min-w-0 flex-col gap-6", "aria-label": def.name, onSubmit: (event) => {
                event.preventDefault();
                if (dirty && !readOnly)
                    void submit();
            }, children: [_jsx(motion.div, { ...cardMotion, children: _jsx(Card, { children: _jsxs(CardHeaderWithActions, { actions: testable ? (_jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "gap-1.5 bg-transparent", onClick: () => setTesting(true), children: [_jsx(PlugZap, { className: "h-4 w-4", "aria-hidden": true }), "Testar conex\u00E3o"] })) : null, children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [def.name, _jsx(IntegrationStatusDot, { health: data.health })] }), _jsx(CardDescription, { children: def.description }), data.health.status === "untested" && _jsxs("p", { className: "text-xs text-muted-foreground", children: [INTEGRATION_UNTESTED_MESSAGE, "."] }), _jsx("p", { className: "text-xs text-muted-foreground", children: data.updatedAt ? `Última alteração em ${formatLogTimestamp(data.updatedAt).slice(0, 16)}` : NEVER_SAVED_TEXT })] }) }) }), hasApiDocs(def) && _jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: dirty, readOnly: readOnly, canExplore: capabilities.explore, onExplore: () => setExploring(true) }), publicFields.length > 0 && _jsx(PublicFieldsCard, { fields: publicFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: undo }), _jsx(IntegrationTestDialog, { integrationId: testing ? id : null, onOpenChange: (open) => !open && setTesting(false) })] }, "form")) }));
}
