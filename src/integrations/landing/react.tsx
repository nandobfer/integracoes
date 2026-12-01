"use client"

import { useEffect, useImperativeHandle, useRef, useState, type ComponentType, type ReactNode, type Ref } from "react"
import { useForm, type FieldValues, type UseFormReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion } from "framer-motion"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArchiveRestore, Eye, FileText, Send, Undo2 } from "lucide-react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ZodType } from "zod"
import type { ApiResponse } from "../../core/api-types"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { useTargetProps } from "../../react/provider"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../react/ui/dialog"
import { Input } from "../../react/ui/input"
import { Label } from "../../react/ui/label"
import { Skeleton } from "../../react/ui/skeleton"
import { LandingEditorScreen } from "./react/editor/LandingEditor"
import type { LandingEditorClientOptions } from "./react/editor/controller"
import { LANDING_INTEGRATION_ID, LANDING_NOTES_MAX, LANDING_PUBLISHED_EVENT, LANDING_UNCHANGED_MESSAGE, sameContentBySchema, type LandingOverviewDto, type LandingVersionDto, type LandingVersionSummary } from "./index"

export { LandingEditorScreen, LandingPreviewSkeleton } from "./react/editor/LandingEditor"
export { LandingEditorProvider, useLandingEditor, type LandingEditorClientOptions, type LandingEditorController, type LandingSelection } from "./react/editor/controller"
export { landingEditorApi, landingEditorKeys, useLandingEditorState } from "./react/editor/api"
export { LandingDraftSync, LANDING_SAVE_DELAY_MS, type LandingSaveStatus } from "./react/editor/sync"
export { PreviewFrame, previewScale, LANDING_DEVICE_WIDTH, LANDING_ZOOM_LEVELS, type LandingZoom } from "./react/editor/PreviewFrame"
export * from "./react/editor/commands"

/**
 * Telas da Landing Page: card da vigente (rascunho da próxima versão ou, sem permissão de publicar, a prévia), histórico
 * com "Ver" e "Restaurar", modal da versão e a confirmação de publicar. O app injeta os campos do conteúdo (`Fields`), a
 * prévia (`Preview`), o schema da publicação e o conteúdo de fábrica.
 */

/** Campos do conteúdo (abas, listas…) dentro do rascunho; `form` é o do rascunho (`{ conteudo, notas }`). */
export type LandingFieldsComponent<V extends FieldValues = FieldValues> = ComponentType<{ form: UseFormReturn<V>; disabled: boolean }>
/** Prévia de um conteúdo (somente leitura). */
export type LandingPreviewComponent = ComponentType<{ content: unknown }>
/** Guarda de saída com alterações não salvas do app (aviso ao trocar de tela). */
export type LandingUnsavedGuard = ComponentType<{ dirty: boolean; onDiscard: () => void }>

export interface LandingClientOptions<V extends FieldValues = FieldValues> {
    /** Schema da publicação (`landingPublishSchemaFor(schemaDoConteudo)`), o mesmo da API. */
    publishSchema: ZodType
    /** Schema do conteúdo, para comparar com a vigente (padrão: o `conteudo` do `publishSchema`). */
    contentSchema?: ZodType
    defaultContent: unknown
    Fields: LandingFieldsComponent<V>
    Preview: LandingPreviewComponent
    UnsavedGuard?: LandingUnsavedGuard
}

export const landingKeys = { all: ["landing"] as const, overview: () => ["landing", "overview"] as const, version: (versao: number) => ["landing", "version", versao] as const }
// Não use `/integrations/landing`: é a rota do detalhe genérico da integração.
const BASE = "/integrations/landing/versions"

export const formatLandingDateTime = (iso: string) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })

export function useLandingOverview(enabled = true) {
    return useQuery({ queryKey: landingKeys.overview(), enabled, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingOverviewDto>>(BASE)).data) })
}

const fetchVersion = async (versao: number) => unwrapApi((await integrationsApi().get<ApiResponse<LandingVersionDto>>(BASE, { params: { versao } })).data)

export function useLandingVersion(versao: number | null) {
    return useQuery({ queryKey: landingKeys.version(versao ?? 0), enabled: versao !== null, queryFn: () => fetchVersion(versao!) })
}

/** Conteúdo de uma versão sob demanda (o "Restaurar" do histórico), pelo mesmo cache do "Ver". */
export function useFetchLandingVersion() {
    const queryClient = useQueryClient()
    return (versao: number) => queryClient.fetchQuery({ queryKey: landingKeys.version(versao), queryFn: () => fetchVersion(versao) })
}

export function usePublishLanding() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (input: { conteudo: unknown; notas: string }) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number }>>(BASE, input)).data),
        onSuccess: ({ versao }) => {
            toast.success(`Versão ${versao} publicada`)
            void queryClient.invalidateQueries({ queryKey: landingKeys.all })
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão"))
            void queryClient.invalidateQueries({ queryKey: landingKeys.overview() })
        },
    })
}

/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export function useLandingRealtime(enabled = true) {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const name = integrationDebugChannel(LANDING_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refresh = () => void queryClient.invalidateQueries({ queryKey: landingKeys.all })
        channel.bind(LANDING_PUBLISHED_EVENT, refresh)
        return () => {
            channel.unbind(LANDING_PUBLISHED_EVENT, refresh)
            releaseChannel(name)
        }
    }, [enabled, queryClient])
}

/** Confirmação padrão (publicar, substituir o rascunho). */
function Confirm({ open, onOpenChange, title, description, confirmLabel, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void }) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

/** Pedido do histórico: carregar uma versão no rascunho (com confirmação se houver alteração não publicada). */
export interface LandingEditorHandle {
    restore: (version: LandingVersionDto) => void
}

interface DraftValues {
    conteudo: unknown
    notas: string
}

/**
 * Rascunho da próxima versão, a partir da vigente (ou do conteúdo de fábrica). "Voltar para a vigente" descarta o
 * rascunho; restaurar uma versão do histórico a carrega no rascunho, para publicar como versão nova. Nada do histórico
 * se perde. Conteúdo igual ao da vigente não é publicado. Sem `<form>`: o card fica dentro do formulário da integração.
 */
export function LandingDraftEditor({ vigente, options, handleRef }: { vigente: LandingVersionDto | null; options: LandingClientOptions; handleRef?: Ref<LandingEditorHandle> }) {
    const publish = usePublishLanding()
    const base: DraftValues = { conteudo: vigente?.conteudo ?? options.defaultContent, notas: "" }
    const form = useForm<DraftValues>({ resolver: zodResolver(options.publishSchema as never), defaultValues: base, mode: "onChange" })
    const { errors, isDirty } = form.formState
    const [pending, setPending] = useState<DraftValues | null>(null)
    const [unchanged, setUnchanged] = useState(false)
    const [restoredFrom, setRestoredFrom] = useState<number | null>(null)
    const [replacing, setReplacing] = useState<LandingVersionDto | null>(null)
    const Fields = options.Fields as unknown as LandingFieldsComponent<DraftValues>
    const Guard = options.UnsavedGuard
    const contentSchema = options.contentSchema ?? (options.publishSchema as unknown as { shape?: { conteudo?: ZodType } }).shape?.conteudo

    const backToCurrent = () => {
        form.reset(base)
        setUnchanged(false)
        setRestoredFrom(null)
    }
    const applyRestore = (version: LandingVersionDto) => {
        // A vigente continua como base: o rascunho fica "alterado" e "Voltar para a vigente" desfaz.
        form.reset({ conteudo: version.conteudo, notas: "" }, { keepDefaultValues: true })
        setUnchanged(false)
        setRestoredFrom(version.versao)
    }
    useImperativeHandle(handleRef, () => ({
        restore: (version) => {
            if (form.formState.isDirty) setReplacing(version)
            else applyRestore(version)
        },
    }))

    const requestPublish = () =>
        void form.handleSubmit((values) => {
            const output = options.publishSchema.parse(values) as DraftValues
            const same = contentSchema ? sameContentBySchema(contentSchema, output.conteudo, base.conteudo) : JSON.stringify(output.conteudo) === JSON.stringify(base.conteudo)
            setUnchanged(same)
            if (!same) setPending(output)
        })()

    const next = (vigente?.versao ?? 0) + 1
    return (
        <div role="group" className="flex flex-col gap-4" aria-label="Nova versão da página de apresentação">
            <AnimatePresence initial={false}>
                {restoredFrom !== null && (
                    <motion.p key="restored" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden rounded-md bg-muted px-3 py-2 text-sm" role="status">
                        Rascunho com o conteúdo da versão {restoredFrom}. Publique para que ele volte a valer, como versão {next}.
                    </motion.p>
                )}
            </AnimatePresence>
            <Fields form={form} disabled={publish.isPending} />
            <div className="space-y-2">
                <Label htmlFor="landing-notas">Resumo das mudanças (opcional)</Label>
                <Input id="landing-notas" maxLength={LANDING_NOTES_MAX} disabled={publish.isPending} aria-invalid={Boolean(errors.notas) || undefined} {...form.register("notas")} />
                {errors.notas?.message && <p className="text-xs text-destructive">{errors.notas.message}</p>}
            </div>
            {unchanged && (
                <p role="alert" className="text-sm text-destructive">
                    {LANDING_UNCHANGED_MESSAGE}
                </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" disabled={!isDirty || publish.isPending} onClick={backToCurrent}>
                    <Undo2 aria-hidden />
                    {vigente ? "Voltar para a vigente" : "Voltar para o de fábrica"}
                </Button>
                <Button type="button" disabled={!isDirty || publish.isPending} onClick={requestPublish}>
                    <Send aria-hidden />
                    {publish.isPending ? "Publicando…" : "Publicar nova versão"}
                </Button>
            </div>
            <Confirm
                open={pending !== null}
                onOpenChange={(open) => !open && setPending(null)}
                title="Publicar nova versão?"
                description={`A página de apresentação passa a usar a versão ${next} imediatamente. Versões publicadas não podem ser editadas, mas qualquer uma pode ser restaurada depois.`}
                confirmLabel="Publicar"
                onConfirm={() => {
                    if (pending) void publish.mutateAsync(pending).catch(() => undefined)
                    setPending(null)
                }}
            />
            <Confirm
                open={replacing !== null}
                onOpenChange={(open) => !open && setReplacing(null)}
                title="Substituir o rascunho?"
                description={`As alterações que ainda não foram publicadas serão trocadas pelo conteúdo da versão ${replacing?.versao ?? ""}.`}
                confirmLabel="Substituir"
                onConfirm={() => {
                    if (replacing) applyRestore(replacing)
                    setReplacing(null)
                }}
            />
            {Guard && <Guard dirty={isDirty} onDiscard={backToCurrent} />}
        </div>
    )
}

/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver" e, para quem publica, "Restaurar". */
export function LandingHistoryList({ historico, vigente, onView, onRestore, restoring }: { historico: LandingVersionSummary[]; vigente: number | null; onView: (versao: number) => void; onRestore?: (versao: number) => void; restoring: number | null }) {
    if (!historico.length) return <EmptyState icon={FileText} title="Nenhuma versão publicada" description="A página de apresentação usa os textos de fábrica até a primeira publicação." />
    return (
        <ul className="divide-y rounded-md border" aria-label="Versões publicadas">
            <AnimatePresence initial={false}>
                {historico.map((item) => (
                    <motion.li key={item.versao} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
                        <span className="flex min-w-0 flex-col">
                            <span className="flex items-center gap-2 font-medium">
                                Versão {item.versao}
                                {item.versao === vigente && <Badge variant="success">Vigente</Badge>}
                            </span>
                            <span className="truncate text-sm text-muted-foreground">
                                {formatLandingDateTime(item.publicadoEm)}
                                {item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : ""}
                                {item.notas ? ` · ${item.notas}` : ""}
                            </span>
                        </span>
                        <span className="flex shrink-0 gap-2">
                            <Button type="button" size="sm" variant="ghost" aria-label={`Ver versão ${item.versao}`} onClick={() => onView(item.versao)}>
                                <Eye aria-hidden />
                                Ver
                            </Button>
                            {onRestore && (
                                <Button type="button" size="sm" variant="ghost" aria-label={`Restaurar a versão ${item.versao} no rascunho`} disabled={restoring === item.versao} onClick={() => onRestore(item.versao)}>
                                    <ArchiveRestore aria-hidden />
                                    {restoring === item.versao ? "Restaurando…" : "Restaurar"}
                                </Button>
                            )}
                        </span>
                    </motion.li>
                ))}
            </AnimatePresence>
        </ul>
    )
}

/** Conteúdo de uma versão publicada (o "Ver" do histórico), com "Restaurar no rascunho" para quem publica. */
export function LandingVersionModal({ versao, onClose, onRestore, Preview }: { versao: number | null; onClose: () => void; onRestore?: (version: LandingVersionDto) => void; Preview: LandingPreviewComponent }) {
    const query = useLandingVersion(versao)
    const data = query.data
    return (
        <Dialog open={versao !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{`Versão ${versao ?? ""}`}</DialogTitle>
                    <DialogDescription>{data ? `Publicada em ${formatLandingDateTime(data.publicadoEm)}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}` : "Carregando…"}</DialogDescription>
                </DialogHeader>
                {query.isError ? (
                    <p role="alert" className="text-sm text-destructive">
                        {apiErrorMessage(query.error, "Não foi possível carregar a versão")}
                    </p>
                ) : data ? (
                    <div className="flex flex-col gap-4">
                        <div className="max-h-[60vh] overflow-y-auto pr-2">
                            <Preview content={data.conteudo} />
                        </div>
                        {onRestore && (
                            <div className="flex justify-end border-t pt-4">
                                <Button type="button" onClick={() => onRestore(data)}>
                                    <ArchiveRestore aria-hidden />
                                    Restaurar no rascunho
                                </Button>
                            </div>
                        )}
                    </div>
                ) : (
                    <Skeleton className="h-64 w-full" />
                )}
            </DialogContent>
        </Dialog>
    )
}

function Section({ title, description, delay, target, children }: { title: string; description?: string; delay: number; target: Record<string, string | undefined>; children: ReactNode }) {
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay }} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    {description && <CardDescription>{description}</CardDescription>}
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </motion.div>
    )
}

/**
 * Página de apresentação versionada: cada publicação é uma versão imutável; qualquer versão pode ser vista e restaurada
 * no rascunho para virar a versão seguinte. Sem permissão de publicar (`readOnly`), só a prévia da vigente.
 */
export function LandingCard({ readOnly = false, options }: { readOnly?: boolean; options: LandingClientOptions }) {
    const query = useLandingOverview()
    useLandingRealtime()
    const fetchVersion = useFetchLandingVersion()
    const [viewing, setViewing] = useState<number | null>(null)
    const [restoring, setRestoring] = useState<number | null>(null)
    const editor = useRef<LandingEditorHandle>(null)
    const contentTarget = useTargetProps("landing.conteudo")
    const historyTarget = useTargetProps("landing.historico")
    const Preview = options.Preview
    const canEdit = !readOnly
    const vigente = query.data?.vigente ?? null
    const description = vigente
        ? `Versão vigente: ${vigente.versao}, publicada em ${formatLandingDateTime(vigente.publicadoEm)}${vigente.publicadoPorNome ? ` por ${vigente.publicadoPorNome}` : ""}. Publicar gera uma nova versão, que vale na página na hora.`
        : "Nenhuma versão publicada: a página usa os textos de fábrica. Publicar gera a versão 1."

    const restoreVersion = async (versao: number) => {
        setRestoring(versao)
        try {
            editor.current?.restore(await fetchVersion(versao))
        } catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível carregar a versão"))
        } finally {
            setRestoring(null)
        }
    }

    return (
        <>
            <Section title="Página de apresentação" description={query.data ? description : undefined} delay={0.05} target={contentTarget}>
                <AnimatePresence mode="wait" initial={false}>
                    {query.isLoading ? (
                        <motion.div key="loading">
                            <Skeleton className="h-96 w-full" />
                        </motion.div>
                    ) : query.isError || !query.data ? (
                        <motion.div key="error">
                            <ErrorState title="Não foi possível carregar a página de apresentação" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                        </motion.div>
                    ) : (
                        <motion.div key={`ok-${vigente?.versao ?? 0}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                            {canEdit ? <LandingDraftEditor key={vigente?.versao ?? 0} handleRef={editor} vigente={vigente} options={options} /> : <Preview content={vigente?.conteudo ?? options.defaultContent} />}
                        </motion.div>
                    )}
                </AnimatePresence>
            </Section>
            {query.data && (
                <Section title="Histórico de versões" description="Versões publicadas não mudam. Restaurar leva o conteúdo ao rascunho, para publicar como versão nova." delay={0.1} target={historyTarget}>
                    <LandingHistoryList historico={query.data.historico} vigente={vigente?.versao ?? null} onView={setViewing} onRestore={canEdit ? (versao) => void restoreVersion(versao) : undefined} restoring={restoring} />
                </Section>
            )}
            <LandingVersionModal
                versao={viewing}
                Preview={Preview}
                onClose={() => setViewing(null)}
                onRestore={
                    canEdit
                        ? (version) => {
                              setViewing(null)
                              editor.current?.restore(version)
                          }
                        : undefined
                }
            />
        </>
    )
}

/** Editor por blocos: a prévia editável no lugar do formulário (kit do app). */
export interface LandingEditorModeOptions<X = unknown> {
    editor: LandingEditorClientOptions<X>
}

/**
 * Adaptador de cliente: os cards da Landing Page no editor padrão. Com `editor`, a tela inteira é a prévia editável
 * (as capacidades vêm do servidor); sem ele, o rascunho em formulário de sempre.
 */
export function landingClient<V extends FieldValues = FieldValues, X = unknown>(options: LandingClientOptions<V> | LandingEditorModeOptions<X>): IntegrationClientAdapter {
    if ("editor" in options) {
        const editor = options.editor as unknown as LandingEditorClientOptions<unknown>
        // O editor publica por conta própria e ocupa a área visível: sem o rodapé "Desfazer"/"Salvar" da central embaixo.
        return defineIntegrationClient({ id: LANDING_INTEGRATION_ID, cards: () => <LandingEditorScreen options={editor} />, formActions: false })
    }
    return defineIntegrationClient({ id: LANDING_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <LandingCard readOnly={readOnly} options={options as unknown as LandingClientOptions} /> })
}
export { landingAiAgentTabs } from "./react/agents"
