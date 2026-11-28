"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import Link from "next/link"
import * as nextNavigation from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Activity, Brain, Inbox, Lock, Network, Settings2, Share2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChannelDetail, createHttpDataSource, EngramindNetwork, EngramindProvider, type ChannelLabel, type NavigationAdapter, type RenderLinkProps } from "@engramind/client/react"
import type { ApiResponse } from "../../core/api-types"
import { integrationDebugChannel, isCardManagedField, type PublicFieldValue } from "../../index"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { ApiDocsCard } from "../../react/central/detail/ApiDocsCard"
import { DetailActions } from "../../react/central/detail/DetailActions"
import { DetailHeader } from "../../react/central/detail/DetailHeader"
import { cardMotion } from "../../react/central/detail/draft"
import { hasApiDocs } from "../../react/central/detail/EditorForm"
import { PublicFieldsCard } from "../../react/central/detail/PublicFieldsCard"
import { SecretFieldsCard } from "../../react/central/detail/SecretFieldsCard"
import { IconAction } from "../../react/ui/icon-action"
import { IntegrationTabs, type IntegrationTabDef } from "../../react/central/tabs/IntegrationTabs"
import { useIntegrationTab } from "../../react/central/tabs/useIntegrationTab"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { useIntegrationsRegistry, useTargetProps } from "../../react/provider"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Skeleton } from "../../react/ui/skeleton"
import { APP_UNIVERSE_LABELS_PATH, APP_UNIVERSE_PROXY_PATH, ENGRAMIND_INTEGRATION_ID, ENGRAMIND_TABS, ENGRAMIND_UPDATED_EVENT, MEMORIES_FORBIDDEN_CODE, type BootstrapDto, type BootstrapStepStatus, type EngramindConnectionDto, type EngramindTab, type PendingWriteDto } from "./index"

/** Textos e opções do app nas abas do Engramind. */
export interface EngramindClientOptions {
    /** Slug do app no Engramind e o nome exibido no universo. */
    app: string
    appName: string
    /** Prefixo do armazenamento local do universo (posições, filtros). */
    storagePrefix?: string
    /** Descrição do card da configuração automática (o que ela cria). */
    bootstrapDescription?: string
    /** Rótulo do token do agente principal no card de estado. */
    primaryAgentTokenLabel?: string
    /** Quem grava as pendências (descrição do card). */
    pendingDescription?: string
    /** Como o app lê o contexto (descrição do card de estado). */
    healthDescription?: string
}

export const engramindKeys = { connection: ["engramind", "connection"] as const, labels: ["integrations", "engramind", "app-universe-labels"] as const }

const when = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : "nunca")
const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } }

/** Estado da integração (configuração automática, saúde do contexto e pendências), ao vivo pelo tempo real. */
export function useEngramindConnection() {
    const queryClient = useQueryClient()
    const query = useQuery({ queryKey: engramindKeys.connection, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<EngramindConnectionDto>>("/integrations/engramind/connection")).data) })
    useEffect(() => {
        if (!isRealtimeAvailable()) return
        const name = integrationDebugChannel(ENGRAMIND_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const onUpdate = () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection })
        channel.bind(ENGRAMIND_UPDATED_EVENT, onUpdate)
        return () => {
            channel.unbind(ENGRAMIND_UPDATED_EVENT, onUpdate)
            releaseChannel(name)
        }
    }, [queryClient])
    return query
}

export function useRunBootstrap() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post<ApiResponse<BootstrapDto>>("/integrations/engramind/connection/bootstrap")).data),
        onSuccess: (result) => {
            if (result.ok) toast.success("Configuração automática concluída")
            else toast.error("A configuração automática parou num passo. Confira o motivo na lista.")
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível executar a configuração automática")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    })
}

export function useFlushPendingWrites() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post<ApiResponse<{ delivered: number; failed: number; remaining: number }>>("/integrations/engramind/pending-writes")).data),
        onSuccess: (result) => toast.success(`${result.delivered} entregue(s) · ${result.remaining} na fila`),
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível entregar as pendências")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    })
}

export function useDiscardPendingWrite() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            await integrationsApi().delete(`/integrations/engramind/pending-writes/${encodeURIComponent(id)}`)
        },
        onSuccess: () => toast.success("Pendência descartada"),
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível descartar a pendência")),
        onSettled: () => void queryClient.invalidateQueries({ queryKey: engramindKeys.connection }),
    })
}

function Section({ icon, title, description, actions, target, children }: { icon: ReactNode; title: string; description: string; actions?: ReactNode; target?: Record<string, string | undefined>; children: ReactNode }) {
    return (
        <motion.div {...cardMotion} {...target}>
            <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                    <div className="flex gap-3">
                        <span className="mt-0.5 text-muted-foreground [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
                        <div className="space-y-1.5">
                            <CardTitle>{title}</CardTitle>
                            <CardDescription>{description}</CardDescription>
                        </div>
                    </div>
                    {actions}
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </motion.div>
    )
}

const STATUS: Record<BootstrapStepStatus, { label: string; variant: "success" | "secondary" | "warning" | "destructive" }> = {
    ok: { label: "OK", variant: "success" },
    skipped: { label: "Já estava pronto", variant: "secondary" },
    warn: { label: "Atenção", variant: "warning" },
    error: { label: "Erro", variant: "destructive" },
    pending: { label: "Não executado", variant: "secondary" },
}

/** Configuração automática: app, agentes, canais, assinaturas, tokens dos agentes e webhook (idempotente). */
export function BootstrapCard({ state, readOnly, description }: { state: EngramindConnectionDto; readOnly: boolean; description: string }) {
    const reducedMotion = useReducedMotion()
    const run = useRunBootstrap()
    const bootstrap = state.bootstrap
    const target = useTargetProps("engramind.configuracao")
    return (
        <Section
            icon={<Network />}
            title="Configuração automática"
            description={description}
            target={target}
            actions={
                !readOnly && (
                    <Button type="button" size="sm" disabled={!state.configured || run.isPending} onClick={() => run.mutate()}>
                        {run.isPending ? "Configurando…" : bootstrap ? "Repetir configuração automática" : "Executar configuração automática"}
                    </Button>
                )
            }
        >
            {!state.configured && <p className="text-sm text-muted-foreground">Preencha a URL base e o token do app na aba Geral e salve antes de executar.</p>}
            {state.configured && !bootstrap && <p className="text-sm text-muted-foreground">Ainda não executada.</p>}
            {bootstrap && (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Última execução em {when(bootstrap.ranAt)}</p>
                    <ul className="flex flex-col divide-y rounded-lg border" aria-label="Passos da configuração automática">
                        <AnimatePresence initial={false}>
                            {bootstrap.steps.map((step, index) => (
                                <motion.li
                                    key={step.id}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : index * 0.03 }}
                                    className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-start sm:justify-between"
                                    data-step={step.id}
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm">{step.label}</p>
                                        {step.message && <p className="break-words text-sm text-muted-foreground">{step.message}</p>}
                                    </div>
                                    <Badge variant={STATUS[step.status].variant}>{STATUS[step.status].label}</Badge>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                </div>
            )}
        </Section>
    )
}

/** Estado do contexto das memórias (último OK, indisponível desde), do token do agente e do webhook. */
export function HealthCard({ state, primaryAgentTokenLabel, description }: { state: EngramindConnectionDto; primaryAgentTokenLabel: string; description: string }) {
    const health = state.memoryContext
    return (
        <Section icon={<Activity />} title="Estado" description={description}>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                    <dt className="text-sm text-muted-foreground">Contexto das memórias</dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2">{health.unavailable ? <Badge variant="destructive">{`Indisponível desde ${when(health.since)}`}</Badge> : <Badge variant="success">Disponível</Badge>}</dd>
                    {health.unavailable && <p className="mt-1 text-sm text-muted-foreground">O app usa o último contexto em cache.{health.reason ? ` Motivo: ${health.reason}` : ""}</p>}
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">Última leitura com sucesso</dt>
                    <dd className="mt-1 text-sm">{when(health.lastOkAt)}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">{primaryAgentTokenLabel}</dt>
                    <dd className="mt-1">{state.agentTokenConfigured ? <Badge variant="success">Configurado</Badge> : <Badge variant="warning">Ausente: execute a configuração automática</Badge>}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">Webhook</dt>
                    <dd className="mt-1 break-all text-sm">
                        {state.webhookUrl ?? "Sem URL pública"} {state.webhookSecretConfigured ? <Badge variant="success">Registrado</Badge> : <Badge variant="secondary">Não registrado</Badge>}
                    </dd>
                </div>
            </dl>
        </Section>
    )
}

const OP_LABELS: Record<PendingWriteDto["op"], string> = { upsert: "Criar", update: "Editar", archive: "Remover" }

/** Fila das memórias que o Engramind não aceitou (fora do ar): total, falhas, entregar agora e descartar. */
export function PendingWritesCard({ state, readOnly, description }: { state: EngramindConnectionDto; readOnly: boolean; description: string }) {
    const reducedMotion = useReducedMotion()
    const flush = useFlushPendingWrites()
    const discard = useDiscardPendingWrite()
    const [discarding, setDiscarding] = useState<PendingWriteDto | null>(null)
    const pending = state.pending
    return (
        <>
            <Section
                icon={<Inbox />}
                title="Pendências"
                description={description}
                actions={
                    !readOnly &&
                    pending.total > 0 && (
                        <Button type="button" size="sm" variant="outline" disabled={flush.isPending} onClick={() => flush.mutate()}>
                            {flush.isPending ? "Entregando…" : "Entregar agora"}
                        </Button>
                    )
                }
            >
                <div className="space-y-3">
                    <p className="text-sm">
                        <motion.span key={pending.total} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="inline-block tabular-nums">
                            {pending.total}
                        </motion.span>{" "}
                        na fila
                        <span className="ml-2 text-sm text-muted-foreground">· última entrega {when(pending.lastRunAt)}</span>
                    </p>
                    <ul className="flex flex-col divide-y rounded-lg border empty:hidden" aria-label="Pendências com falha">
                        <AnimatePresence initial={false}>
                            {pending.failures.map((item) => (
                                <motion.li
                                    key={item.id}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                                    className="flex items-start justify-between gap-3 px-3 py-2"
                                    data-pending={item.id}
                                >
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-2 text-sm">
                                            {OP_LABELS[item.op]} <span className="break-all text-sm text-muted-foreground">{item.channel}</span>
                                            {item.failed ? <Badge variant="destructive">Recusada</Badge> : <Badge variant="warning">{`${item.attempts} tentativa(s)`}</Badge>}
                                        </p>
                                        {item.error && <p className="break-words text-sm text-muted-foreground">{item.error}</p>}
                                    </div>
                                    {!readOnly && <IconAction icon={Trash2} label="Descartar pendência" tone="danger" onClick={() => setDiscarding(item)} />}
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                </div>
            </Section>
            <AlertDialog open={discarding !== null} onOpenChange={(open) => !open && setDiscarding(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Descartar a pendência?</AlertDialogTitle>
                        <AlertDialogDescription>A gravação não chega ao Engramind e não pode ser recuperada.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                if (discarding) void discard.mutateAsync(discarding.id).catch(() => undefined)
                                setDiscarding(null)
                            }}
                        >
                            Descartar pendência
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

const DEFAULT_TEXTS = {
    bootstrapDescription: "Cria os agentes, os canais, as assinaturas, os tokens dos agentes e o webhook. Pode ser repetida sem duplicar nada.",
    primaryAgentTokenLabel: "Token do agente",
    pendingDescription: "Memórias gravadas enquanto o Engramind estava fora do ar. A rotina entrega a cada minuto.",
    healthDescription: "Como o app está lendo as memórias do Engramind.",
}

/** Aba "Rede de memórias": configuração automática, estado do contexto e pendências (ao vivo). */
export function EngramindStatusPanel({ readOnly, options }: { readOnly: boolean; options: EngramindClientOptions }) {
    const query = useEngramindConnection()
    const texts = { ...DEFAULT_TEXTS, ...options }
    if (query.isLoading) {
        return (
            <div className="flex flex-col gap-6" role="status" aria-label="Carregando o estado do Engramind">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-32 w-full" />
            </div>
        )
    }
    if (query.isError || !query.data) return <ErrorState title="Não foi possível carregar o estado do Engramind" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
    return (
        <>
            <BootstrapCard state={query.data} readOnly={readOnly} description={texts.bootstrapDescription} />
            <HealthCard state={query.data} primaryAgentTokenLabel={texts.primaryAgentTokenLabel} description={texts.healthDescription} />
            <PendingWritesCard state={query.data} readOnly={readOnly} description={texts.pendingDescription} />
        </>
    )
}

// ---------------------------------------------------------------------------
// Aba Memórias: a rede do app inteiro, só leitura
// ---------------------------------------------------------------------------

const navigation: NavigationAdapter = {
    useRouter: () => nextNavigation.useRouter(),
    usePathname: () => nextNavigation.usePathname(),
    useSearchParams: () => nextNavigation.useSearchParams(),
}
const renderLink = ({ href, children, ...props }: RenderLinkProps) => (
    <Link href={href} {...(props as Record<string, unknown>)}>
        {children}
    </Link>
)
const notify = (kind: "success" | "error" | "info" | "warning", message: string) => toast[kind](message)

function errorCode(error: unknown): string | undefined {
    return (error as { response?: { data?: { code?: string } } } | null)?.response?.data?.code
}

/** Rótulos do servidor no formato da lib (o nome legível; nunca o identificador técnico). */
function labelsFromRecord(record: Record<string, ChannelLabel>): Map<string, ChannelLabel> {
    return new Map(Object.entries(record))
}

/** Rede do app (escopo único, com `QueryClient` próprio: as chaves da lib não levam a fonte de dados). */
function AppUniverse({ labels, channelSlug, tabPath, options }: { labels: Record<string, ChannelLabel>; channelSlug: string | null; tabPath: string; options: EngramindClientOptions }) {
    const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 30_000 } } }))
    const dataSource = useMemo(() => createHttpDataSource({ basePath: APP_UNIVERSE_PROXY_PATH }), [])
    const channelLabels = useMemo(() => labelsFromRecord(labels), [labels])
    return (
        <QueryClientProvider client={queryClient}>
            <EngramindProvider
                dataSource={dataSource}
                mode="app"
                app={options.app}
                appName={options.appName}
                events={null}
                navigation={navigation}
                renderLink={renderLink}
                notify={notify}
                channelLabels={channelLabels}
                hideChannelSlug
                hrefs={{ network: tabPath, channel: (slug: string) => `${tabPath}/canais/${encodeURIComponent(slug)}` }}
                storagePrefix={options.storagePrefix ?? `${options.app}:app:`}
            >
                {channelSlug ? <ChannelDetail slug={channelSlug} /> : <EngramindNetwork />}
            </EngramindProvider>
        </QueryClientProvider>
    )
}

/** Segmentos do caminho depois de `base` (vazio fora dele). */
function segmentsAfter(pathname: string, base: string): string[] {
    if (pathname !== base && !pathname.startsWith(`${base}/`)) return []
    return pathname.slice(base.length).split("/").filter(Boolean).map((part) => decodeURIComponent(part))
}

/**
 * Aba "Memórias": a rede de memórias do app inteiro (agentes × canais), só leitura, com os nomes legíveis dos canais;
 * um canal abre em `.../memorias/canais/<slug>`. Sem o token do app, o aviso de "não configurado"; sem a permissão, o
 * motivo (nunca uma lista parcial); token recusado ou serviço fora, o erro com "Tentar novamente".
 */
export function EngramindMemoriesTab({ configured, options }: { configured: boolean; options: EngramindClientOptions }) {
    const registry = useIntegrationsRegistry()
    const base = registry.path(ENGRAMIND_INTEGRATION_ID)
    const tabPath = `${base}/memorias`
    const pathname = nextNavigation.usePathname()
    const rest = segmentsAfter(pathname, tabPath)
    const channelSlug = rest[0] === "canais" && rest[1] ? rest.slice(1).join("/") : null
    const target = useTargetProps("engramind.memorias")
    const labels = useQuery({
        queryKey: engramindKeys.labels,
        enabled: configured,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<Record<string, ChannelLabel>>>(APP_UNIVERSE_LABELS_PATH)).data),
    })

    return (
        <div className="min-w-0" {...target}>
            <AnimatePresence mode="wait" initial={false}>
                {!configured ? (
                    <motion.div key="not-configured" {...fade} data-testid="memories-not-configured">
                        <EmptyState icon={Share2} title="Rede de memórias não configurada" description="As memórias dos agentes ficam no Engramind. Informe a URL base e o token do app na aba Geral para ver a rede aqui.">
                            <Link href={`${base}/geral`} className="text-sm font-medium text-primary hover:underline">
                                Abrir a aba Geral
                            </Link>
                        </EmptyState>
                    </motion.div>
                ) : labels.isLoading ? (
                    <motion.div key="loading" {...fade}>
                        <Skeleton className="h-[28rem] w-full" />
                    </motion.div>
                ) : labels.isError && errorCode(labels.error) === MEMORIES_FORBIDDEN_CODE ? (
                    <motion.div key="forbidden" {...fade}>
                        <EmptyState icon={Lock} title="Memórias indisponíveis para o seu perfil" description={apiErrorMessage(labels.error, "Sem permissão para ver a rede de memórias.")} />
                    </motion.div>
                ) : labels.isError || !labels.data ? (
                    <motion.div key="error" {...fade}>
                        <ErrorState title="Não foi possível carregar a rede de memórias" description={apiErrorMessage(labels.error, "Confira o token do app na aba Geral e tente novamente.")} onRetry={() => void labels.refetch()} />
                    </motion.div>
                ) : Object.keys(labels.data).length === 0 ? (
                    <motion.div key="empty" {...fade}>
                        <EmptyState icon={Share2} title="Nenhum canal de memórias ainda" description="Os canais aparecem quando os agentes gravam as primeiras memórias ou depois da configuração automática na aba Rede de memórias." />
                    </motion.div>
                ) : (
                    <motion.div key={channelSlug ? `canal-${channelSlug}` : "rede"} {...fade}>
                        <AppUniverse labels={labels.data} channelSlug={channelSlug} tabPath={tabPath} options={options} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

// ---------------------------------------------------------------------------
// Editor em abas
// ---------------------------------------------------------------------------

const ICONS = { geral: Settings2, rede: Network, memorias: Brain } as const
const TABS: readonly IntegrationTabDef<EngramindTab>[] = ENGRAMIND_TABS.map((tab) => ({ ...tab, icon: ICONS[tab.id] }))
const TAB_IDS = ENGRAMIND_TABS.map((tab) => tab.id)

/** Campos da aba Geral (documentação da API, campos, segredos e o rodapé único de salvar). */
function GeneralSections({ def, data, draft, setDraft, dirty, readOnly, pending, capabilities, onUndo, onExplore }: IntegrationEditorFormProps) {
    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field))
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group)
    return (
        <>
            {hasApiDocs(def) && <ApiDocsCard data={data} draft={draft} setDraft={setDraft} dirty={dirty} readOnly={readOnly} canExplore={capabilities.explore} onExplore={onExplore ?? (() => undefined)} />}
            {regularFields.length > 0 && <PublicFieldsCard fields={regularFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} />}
            {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}
            {!readOnly && <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />}
        </>
    )
}

/**
 * Página da integração em abas: Geral (URL base, URL pública e token do app), Rede de memórias (configuração
 * automática, estado do contexto e pendências) e Memórias (a rede do app inteiro, só leitura). Trocar de aba com
 * alterações não salvas pede descarte.
 */
export function EngramindEditorForm(props: IntegrationEditorFormProps & { options: EngramindClientOptions }) {
    const { def, data, dirty, readOnly, onSave, onUndo, options } = props
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<EngramindTab>(TAB_IDS, "geral", dirty, onUndo)
    return (
        <motion.div key="form" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: "easeOut" }} className="flex min-w-0 flex-col gap-6">
            <DetailHeader def={def} data={data} hasAnySecret={def.secretFields.length > 0} />
            <IntegrationTabs tabs={TABS} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções do Engramind">
                {tab === "geral" && (
                    <form
                        className="flex min-w-0 flex-col gap-6"
                        onSubmit={(event) => {
                            event.preventDefault()
                            if (dirty && !readOnly) void onSave()
                        }}
                    >
                        <GeneralSections {...props} />
                    </form>
                )}
                {tab === "rede" && <EngramindStatusPanel readOnly={readOnly} options={options} />}
                {/* Fora do formulário: a rede da lib tem campos e botões próprios. */}
                {tab === "memorias" && <EngramindMemoriesTab configured={Boolean(data.secrets.appToken?.configured && data.publicValues.baseUrl)} options={options} />}
            </IntegrationTabs>
        </motion.div>
    )
}

/** Adaptador de cliente: o editor em abas, com os textos do app. */
export function engramindClient(options: EngramindClientOptions): IntegrationClientAdapter {
    return defineIntegrationClient({ id: ENGRAMIND_INTEGRATION_ID, editor: (props) => <EngramindEditorForm {...props} options={options} /> })
}
