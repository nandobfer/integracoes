"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import * as nextNavigation from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Activity, Brain, Inbox, Lock, Network, Settings2, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChannelDetail, createHttpDataSource, EngramindNetwork, EngramindProvider } from "@engramind/client/react";
import { integrationDebugChannel, isCardManagedField } from "../../index.js";
import { defineIntegrationClient } from "../../react/adapter.js";
import { ApiDocsCard } from "../../react/central/detail/ApiDocsCard.js";
import { DetailActions } from "../../react/central/detail/DetailActions.js";
import { DetailHeader } from "../../react/central/detail/DetailHeader.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { hasApiDocs } from "../../react/central/detail/EditorForm.js";
import { PublicFieldsCard } from "../../react/central/detail/PublicFieldsCard.js";
import { SecretFieldsCard } from "../../react/central/detail/SecretFieldsCard.js";
import { IconAction } from "../../react/ui/icon-action.js";
import { IntegrationTabs } from "../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../react/central/tabs/useIntegrationTab.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { useIntegrationsRegistry, useTargetProps } from "../../react/provider.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { APP_UNIVERSE_LABELS_PATH, APP_UNIVERSE_PROXY_PATH, ENGRAMIND_INTEGRATION_ID, ENGRAMIND_TABS, ENGRAMIND_UPDATED_EVENT, MEMORIES_FORBIDDEN_CODE } from "./index.js";
export const engramindKeys = { connection: ["engramind", "connection"], labels: ["integrations", "engramind", "app-universe-labels"] };
const when = (iso) => (iso ? format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : "nunca");
const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };
/** Estado da integração (configuração automática, saúde do contexto e pendências), ao vivo pelo tempo real. */
export function useEngramindConnection() {
    const queryClient = useQueryClient();
    const query = useQuery({ queryKey: engramindKeys.connection, queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/engramind/connection")).data) });
    useEffect(() => {
        if (!isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(ENGRAMIND_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const onUpdate = () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection });
        channel.bind(ENGRAMIND_UPDATED_EVENT, onUpdate);
        return () => {
            channel.unbind(ENGRAMIND_UPDATED_EVENT, onUpdate);
            releaseChannel(name);
        };
    }, [queryClient]);
    return query;
}
export function useRunBootstrap() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post("/integrations/engramind/connection/bootstrap")).data),
        onSuccess: (result) => {
            if (result.ok)
                toast.success("Configuração automática concluída");
            else
                toast.error("A configuração automática parou num passo. Confira o motivo na lista.");
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível executar a configuração automática")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    });
}
export function useFlushPendingWrites() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post("/integrations/engramind/pending-writes")).data),
        onSuccess: (result) => toast.success(`${result.delivered} entregue(s) · ${result.remaining} na fila`),
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível entregar as pendências")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    });
}
export function useDiscardPendingWrite() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => {
            await integrationsApi().delete(`/integrations/engramind/pending-writes/${encodeURIComponent(id)}`);
        },
        onSuccess: () => toast.success("Pendência descartada"),
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível descartar a pendência")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    });
}
function Section({ icon, title, description, actions, target, children }) {
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-4 space-y-0", children: [_jsxs("div", { className: "flex gap-3", children: [_jsx("span", { className: "mt-0.5 text-muted-foreground [&>svg]:h-5 [&>svg]:w-5", children: icon }), _jsxs("div", { className: "space-y-1.5", children: [_jsx(CardTitle, { children: title }), _jsx(CardDescription, { children: description })] })] }), actions] }), _jsx(CardContent, { children: children })] }) }));
}
const STATUS = {
    ok: { label: "OK", variant: "success" },
    skipped: { label: "Já estava pronto", variant: "secondary" },
    warn: { label: "Atenção", variant: "warning" },
    error: { label: "Erro", variant: "destructive" },
    pending: { label: "Não executado", variant: "secondary" },
};
/** Configuração automática: app, agentes, canais, assinaturas, tokens dos agentes e webhook (idempotente). */
export function BootstrapCard({ state, readOnly, description }) {
    const reducedMotion = useReducedMotion();
    const run = useRunBootstrap();
    const bootstrap = state.bootstrap;
    const target = useTargetProps("engramind.configuracao");
    return (_jsxs(Section, { icon: _jsx(Network, {}), title: "Configura\u00E7\u00E3o autom\u00E1tica", description: description, target: target, actions: !readOnly && (_jsx(Button, { type: "button", size: "sm", disabled: !state.configured || run.isPending, onClick: () => run.mutate(), children: run.isPending ? "Configurando…" : bootstrap ? "Repetir configuração automática" : "Executar configuração automática" })), children: [!state.configured && _jsx("p", { className: "text-sm text-muted-foreground", children: "Preencha a URL base e o token do app na aba Geral e salve antes de executar." }), state.configured && !bootstrap && _jsx("p", { className: "text-sm text-muted-foreground", children: "Ainda n\u00E3o executada." }), bootstrap && (_jsxs("div", { className: "space-y-3", children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: ["\u00DAltima execu\u00E7\u00E3o em ", when(bootstrap.ranAt)] }), _jsx("ul", { className: "flex flex-col divide-y rounded-lg border", "aria-label": "Passos da configura\u00E7\u00E3o autom\u00E1tica", children: _jsx(AnimatePresence, { initial: false, children: bootstrap.steps.map((step, index) => (_jsxs(motion.li, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : index * 0.03 }, className: "flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-start sm:justify-between", "data-step": step.id, children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "text-sm", children: step.label }), step.message && _jsx("p", { className: "break-words text-sm text-muted-foreground", children: step.message })] }), _jsx(Badge, { variant: STATUS[step.status].variant, children: STATUS[step.status].label })] }, step.id))) }) })] }))] }));
}
/** Estado do contexto das memórias (último OK, indisponível desde), do token do agente e do webhook. */
export function HealthCard({ state, primaryAgentTokenLabel, description }) {
    const health = state.memoryContext;
    return (_jsx(Section, { icon: _jsx(Activity, {}), title: "Estado", description: description, children: _jsxs("dl", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("dt", { className: "text-sm text-muted-foreground", children: "Contexto das mem\u00F3rias" }), _jsx("dd", { className: "mt-1 flex flex-wrap items-center gap-2", children: health.unavailable ? _jsx(Badge, { variant: "destructive", children: `Indisponível desde ${when(health.since)}` }) : _jsx(Badge, { variant: "success", children: "Dispon\u00EDvel" }) }), health.unavailable && _jsxs("p", { className: "mt-1 text-sm text-muted-foreground", children: ["O app usa o \u00FAltimo contexto em cache.", health.reason ? ` Motivo: ${health.reason}` : ""] })] }), _jsxs("div", { children: [_jsx("dt", { className: "text-sm text-muted-foreground", children: "\u00DAltima leitura com sucesso" }), _jsx("dd", { className: "mt-1 text-sm", children: when(health.lastOkAt) })] }), _jsxs("div", { children: [_jsx("dt", { className: "text-sm text-muted-foreground", children: primaryAgentTokenLabel }), _jsx("dd", { className: "mt-1", children: state.agentTokenConfigured ? _jsx(Badge, { variant: "success", children: "Configurado" }) : _jsx(Badge, { variant: "warning", children: "Ausente: execute a configura\u00E7\u00E3o autom\u00E1tica" }) })] }), _jsxs("div", { children: [_jsx("dt", { className: "text-sm text-muted-foreground", children: "Webhook" }), _jsxs("dd", { className: "mt-1 break-all text-sm", children: [state.webhookUrl ?? "Sem URL pública", " ", state.webhookSecretConfigured ? _jsx(Badge, { variant: "success", children: "Registrado" }) : _jsx(Badge, { variant: "secondary", children: "N\u00E3o registrado" })] })] })] }) }));
}
const OP_LABELS = { upsert: "Criar", update: "Editar", archive: "Remover" };
/** Fila das memórias que o Engramind não aceitou (fora do ar): total, falhas, entregar agora e descartar. */
export function PendingWritesCard({ state, readOnly, description }) {
    const reducedMotion = useReducedMotion();
    const flush = useFlushPendingWrites();
    const discard = useDiscardPendingWrite();
    const [discarding, setDiscarding] = useState(null);
    const pending = state.pending;
    return (_jsxs(_Fragment, { children: [_jsx(Section, { icon: _jsx(Inbox, {}), title: "Pend\u00EAncias", description: description, actions: !readOnly &&
                    pending.total > 0 && (_jsx(Button, { type: "button", size: "sm", variant: "outline", disabled: flush.isPending, onClick: () => flush.mutate(), children: flush.isPending ? "Entregando…" : "Entregar agora" })), children: _jsxs("div", { className: "space-y-3", children: [_jsxs("p", { className: "text-sm", children: [_jsx(motion.span, { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, className: "inline-block tabular-nums", children: pending.total }, pending.total), " ", "na fila", _jsxs("span", { className: "ml-2 text-sm text-muted-foreground", children: ["\u00B7 \u00FAltima entrega ", when(pending.lastRunAt)] })] }), _jsx("ul", { className: "flex flex-col divide-y rounded-lg border empty:hidden", "aria-label": "Pend\u00EAncias com falha", children: _jsx(AnimatePresence, { initial: false, children: pending.failures.map((item) => (_jsxs(motion.li, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reducedMotion ? 0 : 0.2 }, className: "flex items-start justify-between gap-3 px-3 py-2", "data-pending": item.id, children: [_jsxs("div", { className: "min-w-0", children: [_jsxs("p", { className: "flex flex-wrap items-center gap-2 text-sm", children: [OP_LABELS[item.op], " ", _jsx("span", { className: "break-all text-sm text-muted-foreground", children: item.channel }), item.failed ? _jsx(Badge, { variant: "destructive", children: "Recusada" }) : _jsx(Badge, { variant: "warning", children: `${item.attempts} tentativa(s)` })] }), item.error && _jsx("p", { className: "break-words text-sm text-muted-foreground", children: item.error })] }), !readOnly && _jsx(IconAction, { icon: Trash2, label: "Descartar pend\u00EAncia", tone: "danger", onClick: () => setDiscarding(item) })] }, item.id))) }) })] }) }), _jsx(AlertDialog, { open: discarding !== null, onOpenChange: (open) => !open && setDiscarding(null), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Descartar a pend\u00EAncia?" }), _jsx(AlertDialogDescription, { children: "A grava\u00E7\u00E3o n\u00E3o chega ao Engramind e n\u00E3o pode ser recuperada." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { className: "bg-destructive text-destructive-foreground hover:bg-destructive/90", onClick: () => {
                                        if (discarding)
                                            void discard.mutateAsync(discarding.id).catch(() => undefined);
                                        setDiscarding(null);
                                    }, children: "Descartar pend\u00EAncia" })] })] }) })] }));
}
const DEFAULT_TEXTS = {
    bootstrapDescription: "Cria os agentes, os canais, as assinaturas, os tokens dos agentes e o webhook. Pode ser repetida sem duplicar nada.",
    primaryAgentTokenLabel: "Token do agente",
    pendingDescription: "Memórias gravadas enquanto o Engramind estava fora do ar. A rotina entrega a cada minuto.",
    healthDescription: "Como o app está lendo as memórias do Engramind.",
};
/** Aba "Rede de memórias": configuração automática, estado do contexto e pendências (ao vivo). */
export function EngramindStatusPanel({ readOnly, options }) {
    const query = useEngramindConnection();
    const texts = { ...DEFAULT_TEXTS, ...options };
    if (query.isLoading) {
        return (_jsxs("div", { className: "flex flex-col gap-6", role: "status", "aria-label": "Carregando o estado do Engramind", children: [_jsx(Skeleton, { className: "h-48 w-full" }), _jsx(Skeleton, { className: "h-32 w-full" })] }));
    }
    if (query.isError || !query.data)
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o estado do Engramind", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() });
    return (_jsxs(_Fragment, { children: [_jsx(BootstrapCard, { state: query.data, readOnly: readOnly, description: texts.bootstrapDescription }), _jsx(HealthCard, { state: query.data, primaryAgentTokenLabel: texts.primaryAgentTokenLabel, description: texts.healthDescription }), _jsx(PendingWritesCard, { state: query.data, readOnly: readOnly, description: texts.pendingDescription })] }));
}
// ---------------------------------------------------------------------------
// Aba Memórias: a rede do app inteiro, só leitura
// ---------------------------------------------------------------------------
const navigation = {
    useRouter: () => nextNavigation.useRouter(),
    usePathname: () => nextNavigation.usePathname(),
    useSearchParams: () => nextNavigation.useSearchParams(),
};
const renderLink = ({ href, children, ...props }) => (_jsx(Link, { href: href, ...props, children: children }));
const notify = (kind, message) => toast[kind](message);
function errorCode(error) {
    return error?.response?.data?.code;
}
/** Rótulos do servidor no formato da lib (o nome legível; nunca o identificador técnico). */
function labelsFromRecord(record) {
    return new Map(Object.entries(record));
}
/** Rede do app (escopo único, com `QueryClient` próprio: as chaves da lib não levam a fonte de dados). */
function AppUniverse({ labels, channelSlug, tabPath, options }) {
    const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 30_000 } } }));
    const dataSource = useMemo(() => createHttpDataSource({ basePath: APP_UNIVERSE_PROXY_PATH }), []);
    const channelLabels = useMemo(() => labelsFromRecord(labels), [labels]);
    return (_jsx(QueryClientProvider, { client: queryClient, children: _jsx(EngramindProvider, { dataSource: dataSource, mode: "app", app: options.app, appName: options.appName, events: null, navigation: navigation, renderLink: renderLink, notify: notify, channelLabels: channelLabels, hideChannelSlug: true, hrefs: { network: tabPath, channel: (slug) => `${tabPath}/canais/${encodeURIComponent(slug)}` }, storagePrefix: options.storagePrefix ?? `${options.app}:app:`, children: channelSlug ? _jsx(ChannelDetail, { slug: channelSlug }) : _jsx(EngramindNetwork, {}) }) }));
}
/** Segmentos do caminho depois de `base` (vazio fora dele). */
function segmentsAfter(pathname, base) {
    if (pathname !== base && !pathname.startsWith(`${base}/`))
        return [];
    return pathname.slice(base.length).split("/").filter(Boolean).map((part) => decodeURIComponent(part));
}
/**
 * Aba "Memórias": a rede de memórias do app inteiro (agentes × canais), só leitura, com os nomes legíveis dos canais;
 * um canal abre em `.../memorias/canais/<slug>`. Sem o token do app, o aviso de "não configurado"; sem a permissão, o
 * motivo (nunca uma lista parcial); token recusado ou serviço fora, o erro com "Tentar novamente".
 */
export function EngramindMemoriesTab({ configured, options }) {
    const registry = useIntegrationsRegistry();
    const base = registry.path(ENGRAMIND_INTEGRATION_ID);
    const tabPath = `${base}/memorias`;
    const pathname = nextNavigation.usePathname();
    const rest = segmentsAfter(pathname, tabPath);
    const channelSlug = rest[0] === "canais" && rest[1] ? rest.slice(1).join("/") : null;
    const target = useTargetProps("engramind.memorias");
    const labels = useQuery({
        queryKey: engramindKeys.labels,
        enabled: configured,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get(APP_UNIVERSE_LABELS_PATH)).data),
    });
    return (_jsx("div", { className: "min-w-0", ...target, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: !configured ? (_jsx(motion.div, { ...fade, "data-testid": "memories-not-configured", children: _jsx(EmptyState, { icon: Share2, title: "Rede de mem\u00F3rias n\u00E3o configurada", description: "As mem\u00F3rias dos agentes ficam no Engramind. Informe a URL base e o token do app na aba Geral para ver a rede aqui.", children: _jsx(Link, { href: `${base}/geral`, className: "text-sm font-medium text-primary hover:underline", children: "Abrir a aba Geral" }) }) }, "not-configured")) : labels.isLoading ? (_jsx(motion.div, { ...fade, children: _jsx(Skeleton, { className: "h-[28rem] w-full" }) }, "loading")) : labels.isError && errorCode(labels.error) === MEMORIES_FORBIDDEN_CODE ? (_jsx(motion.div, { ...fade, children: _jsx(EmptyState, { icon: Lock, title: "Mem\u00F3rias indispon\u00EDveis para o seu perfil", description: apiErrorMessage(labels.error, "Sem permissão para ver a rede de memórias.") }) }, "forbidden")) : labels.isError || !labels.data ? (_jsx(motion.div, { ...fade, children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a rede de mem\u00F3rias", description: apiErrorMessage(labels.error, "Confira o token do app na aba Geral e tente novamente."), onRetry: () => void labels.refetch() }) }, "error")) : Object.keys(labels.data).length === 0 ? (_jsx(motion.div, { ...fade, children: _jsx(EmptyState, { icon: Share2, title: "Nenhum canal de mem\u00F3rias ainda", description: "Os canais aparecem quando os agentes gravam as primeiras mem\u00F3rias ou depois da configura\u00E7\u00E3o autom\u00E1tica na aba Rede de mem\u00F3rias." }) }, "empty")) : (_jsx(motion.div, { ...fade, children: _jsx(AppUniverse, { labels: labels.data, channelSlug: channelSlug, tabPath: tabPath, options: options }) }, channelSlug ? `canal-${channelSlug}` : "rede")) }) }));
}
// ---------------------------------------------------------------------------
// Editor em abas
// ---------------------------------------------------------------------------
const ICONS = { geral: Settings2, rede: Network, memorias: Brain };
const TABS = ENGRAMIND_TABS.map((tab) => ({ ...tab, icon: ICONS[tab.id] }));
const TAB_IDS = ENGRAMIND_TABS.map((tab) => tab.id);
/** Campos da aba Geral (documentação da API, campos, segredos e o rodapé único de salvar). */
function GeneralSections({ def, data, draft, setDraft, dirty, readOnly, pending, capabilities, onUndo, onExplore }) {
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
    return (_jsxs(_Fragment, { children: [hasApiDocs(def) && _jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: dirty, readOnly: readOnly, canExplore: capabilities.explore, onExplore: onExplore ?? (() => undefined) }), regularFields.length > 0 && _jsx(PublicFieldsCard, { fields: regularFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] }));
}
/**
 * Página da integração em abas: Geral (URL base, URL pública e token do app), Rede de memórias (configuração
 * automática, estado do contexto e pendências) e Memórias (a rede do app inteiro, só leitura). Trocar de aba com
 * alterações não salvas pede descarte.
 */
export function EngramindEditorForm(props) {
    const { def, data, dirty, readOnly, onSave, onUndo, options } = props;
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(TAB_IDS, "geral", dirty, onUndo);
    return (_jsxs(motion.div, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: def.secretFields.length > 0 }), _jsxs(IntegrationTabs, { tabs: TABS, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es do Engramind", children: [tab === "geral" && (_jsx("form", { className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
                            event.preventDefault();
                            if (dirty && !readOnly)
                                void onSave();
                        }, children: _jsx(GeneralSections, { ...props }) })), tab === "rede" && _jsx(EngramindStatusPanel, { readOnly: readOnly, options: options }), tab === "memorias" && _jsx(EngramindMemoriesTab, { configured: Boolean(data.secrets.appToken?.configured && data.publicValues.baseUrl), options: options })] })] }, "form"));
}
/** Adaptador de cliente: o editor em abas, com os textos do app. */
export function engramindClient(options) {
    return defineIntegrationClient({ id: ENGRAMIND_INTEGRATION_ID, editor: (props) => _jsx(EngramindEditorForm, { ...props, options: options }) });
}
