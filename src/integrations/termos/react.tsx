"use client"

import { useEffect, useState, type ComponentType, type ReactNode } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion } from "framer-motion"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Eye, FileText } from "lucide-react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ApiResponse } from "../../core/api-types"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { cn } from "../../react/lib/utils"
import { useTargetProps } from "../../react/provider"
import { MarkdownText } from "./react/markdown"
import { LegalAiButton } from "./react/ai/LegalAiButton"

export { LegalAiButton, LEGAL_AI_READ_ONLY_MESSAGE } from "./react/ai/LegalAiButton"
export { LegalAiDialog } from "./react/ai/LegalAiDialog"
export { LegalAiProposalReview } from "./react/ai/LegalAiProposalReview"
export { LegalAiQuestion, legalAiAnswerBlock } from "./react/ai/LegalAiQuestion"
export { legalAiKeys, useLegalAiActions, useLegalAiRealtime, useLegalAiState } from "./react/ai/useLegalAi"
export { termosAiAgentTabs } from "./react/agents"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../react/ui/dialog"
import { Input } from "../../react/ui/input"
import { Label } from "../../react/ui/label"
import { OptionTabs } from "../../react/ui/option-tabs"
import { Skeleton } from "../../react/ui/skeleton"
import { Textarea } from "../../react/ui/textarea"
import { LEGAL_NOTES_MAX, LEGAL_PUBLISHED_EVENT, TERMOS_INTEGRATION_ID, legalPublishSchema, type LegalOverviewDto, type LegalPublishInput, type LegalVersionDto, type LegalVersionSummary } from "./index"

/** Campo de Markdown do app (editar e ver). */
export type LegalMarkdownField = ComponentType<{ id: string; label: string; value: string; onChange: (value: string) => void; error?: string; disabled?: boolean }>
/** Guarda de saída com alterações não salvas do app (aviso ao trocar de tela). */
export type LegalUnsavedGuard = ComponentType<{ dirty: boolean; onDiscard: () => void }>

export interface TermosClientOptions {
    MarkdownField?: LegalMarkdownField
    UnsavedGuard?: LegalUnsavedGuard
    /** Texto quando não há versão publicada. */
    emptyDescription?: string
    /**
     * Botão "Construir com IA" (Redator de termos, MON-13). Ligue só com `termosServer({ ai })` no servidor; sem ele,
     * o card fica como antes.
     */
    ai?: boolean
}

export const legalKeys = { all: ["legal"] as const, overview: () => ["legal", "overview"] as const, version: (versao: number) => ["legal", "version", versao] as const }
const BASE = "/integrations/termos/versions"

export const formatLegalDateTime = (iso: string) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })

export function useLegalOverview() {
    return useQuery({ queryKey: legalKeys.overview(), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<LegalOverviewDto>>(BASE)).data) })
}

export function useLegalVersion(versao: number | null) {
    return useQuery({ queryKey: legalKeys.version(versao ?? 0), enabled: versao !== null, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<LegalVersionDto>>(BASE, { params: { versao } })).data) })
}

export function usePublishLegal() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (input: LegalPublishInput) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number }>>(BASE, input)).data),
        onSuccess: ({ versao }) => {
            toast.success(`Versão ${versao} publicada`)
            void queryClient.invalidateQueries({ queryKey: legalKeys.all })
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão"))
            void queryClient.invalidateQueries({ queryKey: legalKeys.overview() })
        },
    })
}

/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export function useLegalRealtime() {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!isRealtimeAvailable()) return
        const name = integrationDebugChannel(TERMOS_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refresh = () => void queryClient.invalidateQueries({ queryKey: legalKeys.all })
        channel.bind(LEGAL_PUBLISHED_EVENT, refresh)
        return () => {
            channel.unbind(LEGAL_PUBLISHED_EVENT, refresh)
            releaseChannel(name)
        }
    }, [queryClient])
}


/** Termos de uso e política de privacidade em abas (somente leitura). */
export function LegalTexts({ termosDeUso, politicaPrivacidade, scrollable = false }: { termosDeUso: string; politicaPrivacidade: string; scrollable?: boolean }) {
    const [doc, setDoc] = useState<"termos" | "privacidade">("termos")
    return (
        <div className="flex flex-col gap-3">
            <OptionTabs aria-label="Documentos" options={[{ value: "termos", label: "Termos de uso" }, { value: "privacidade", label: "Política de privacidade" }]} value={doc} onChange={setDoc} />
            <div className={cn("rounded-md border bg-muted/30 p-4", scrollable && "max-h-[50vh] overflow-y-auto")}>
                <MarkdownText>{doc === "termos" ? termosDeUso : politicaPrivacidade}</MarkdownText>
            </div>
        </div>
    )
}

/** Campo de Markdown padrão: editar no texto longo do app ou ver o resultado. */
const DefaultMarkdownField: LegalMarkdownField = ({ id, label, value, onChange, error, disabled }) => {
    const [mode, setMode] = useState<"editar" | "ver">("editar")
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <OptionTabs aria-label={`Modo de ${label.toLowerCase()}`} options={[{ value: "editar", label: "Editar" }, { value: "ver", label: "Visualizar" }]} value={mode} onChange={setMode} />
            </div>
            {mode === "editar" ? (
                <Textarea id={id} rows={12} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} aria-invalid={Boolean(error) || undefined} />
            ) : (
                <div className="min-h-40 rounded-md border bg-muted/30 p-4">
                    <MarkdownText>{value}</MarkdownText>
                </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    )
}

/**
 * Rascunho da próxima versão, a partir da vigente. Publicar exige confirmação: todos os usuários, inclusive quem
 * publica, precisam aceitar a nova versão. Textos iguais aos da vigente não são publicados. Sem `<form>`.
 */
export function LegalTermsEditor({ vigente, options }: { vigente: LegalVersionDto | null; options: TermosClientOptions }) {
    const publish = usePublishLegal()
    const [confirming, setConfirming] = useState(false)
    const [unchanged, setUnchanged] = useState(false)
    const base: LegalPublishInput = { termosDeUso: vigente?.termosDeUso ?? "", politicaPrivacidade: vigente?.politicaPrivacidade ?? "", notas: "" }
    const form = useForm<LegalPublishInput>({ resolver: zodResolver(legalPublishSchema), defaultValues: base, mode: "onChange" })
    const { errors, isDirty } = form.formState
    const Field = options.MarkdownField ?? DefaultMarkdownField
    const Guard = options.UnsavedGuard

    const requestPublish = form.handleSubmit((values) => {
        const same = vigente && values.termosDeUso.trim() === vigente.termosDeUso && values.politicaPrivacidade.trim() === vigente.politicaPrivacidade
        setUnchanged(Boolean(same))
        if (!same) setConfirming(true)
    })

    return (
        <div role="group" className="flex flex-col gap-4" aria-label="Nova versão dos termos">
            <Controller control={form.control} name="termosDeUso" render={({ field }) => <Field id="legal-termos" label="Termos de uso" value={field.value} onChange={field.onChange} error={errors.termosDeUso?.message} disabled={publish.isPending} />} />
            <Controller
                control={form.control}
                name="politicaPrivacidade"
                render={({ field }) => <Field id="legal-privacidade" label="Política de privacidade" value={field.value} onChange={field.onChange} error={errors.politicaPrivacidade?.message} disabled={publish.isPending} />}
            />
            <div className="space-y-2">
                <Label htmlFor="legal-notas">Resumo das mudanças (opcional)</Label>
                <Input id="legal-notas" maxLength={LEGAL_NOTES_MAX} disabled={publish.isPending} {...form.register("notas")} />
                {errors.notas?.message && <p className="text-xs text-destructive">{errors.notas.message}</p>}
            </div>
            {unchanged && (
                <p role="alert" className="text-sm text-destructive">
                    Os textos são iguais aos da versão vigente.
                </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    disabled={!isDirty || publish.isPending}
                    onClick={() => {
                        form.reset(base)
                        setUnchanged(false)
                    }}
                >
                    Desfazer
                </Button>
                <Button type="button" disabled={!isDirty || publish.isPending} onClick={() => void requestPublish()}>
                    {publish.isPending ? "Publicando…" : "Publicar nova versão"}
                </Button>
            </div>
            <AlertDialog open={confirming} onOpenChange={setConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Publicar nova versão?</AlertDialogTitle>
                        <AlertDialogDescription>{`Todos os usuários, inclusive você, precisarão aceitar a versão ${(vigente?.versao ?? 0) + 1} no próximo acesso. Versões publicadas não podem ser editadas.`}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void publish.mutateAsync(form.getValues()).catch(() => undefined)}>Publicar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            {Guard && <Guard dirty={isDirty} onDiscard={() => form.reset(base)} />}
        </div>
    )
}

/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver". */
export function LegalHistoryList({ historico, vigente, onView }: { historico: LegalVersionSummary[]; vigente: number | null; onView: (versao: number) => void }) {
    if (!historico.length) return <EmptyState icon={FileText} title="Nenhuma versão publicada" description="Publique a primeira versão para abrir o cadastro de novos usuários." />
    return (
        <ul className="divide-y rounded-md border" aria-label="Versões publicadas">
            <AnimatePresence initial={false}>
                {historico.map((item) => (
                    <motion.li key={item.versao} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="flex min-w-0 flex-col">
                            <span className="flex items-center gap-2 font-medium">
                                Versão {item.versao}
                                {item.versao === vigente && <Badge variant="success">Vigente</Badge>}
                            </span>
                            <span className="truncate text-sm text-muted-foreground">
                                {formatLegalDateTime(item.publicadoEm)}
                                {item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : ""}
                                {item.notas ? ` · ${item.notas}` : ""}
                            </span>
                        </span>
                        <Button type="button" size="sm" variant="ghost" aria-label={`Ver versão ${item.versao}`} onClick={() => onView(item.versao)}>
                            <Eye className="mr-1 h-4 w-4" aria-hidden />
                            Ver
                        </Button>
                    </motion.li>
                ))}
            </AnimatePresence>
        </ul>
    )
}

/** Texto de uma versão publicada (o "Ver" do histórico). */
export function LegalVersionModal({ versao, onClose }: { versao: number | null; onClose: () => void }) {
    const query = useLegalVersion(versao)
    const data = query.data
    return (
        <Dialog open={versao !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{`Versão ${versao ?? ""}`}</DialogTitle>
                    <DialogDescription>{data ? `Publicada em ${formatLegalDateTime(data.publicadoEm)}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}` : "Carregando…"}</DialogDescription>
                </DialogHeader>
                {query.isError ? (
                    <p role="alert" className="text-sm text-destructive">
                        {apiErrorMessage(query.error, "Não foi possível carregar a versão")}
                    </p>
                ) : data ? (
                    <LegalTexts termosDeUso={data.termosDeUso} politicaPrivacidade={data.politicaPrivacidade} scrollable />
                ) : (
                    <Skeleton className="h-64 w-full" />
                )}
            </DialogContent>
        </Dialog>
    )
}

function Section({ title, description, delay, target, action, children }: { title: string; description?: string; delay: number; target: Record<string, string | undefined>; action?: ReactNode; children: ReactNode }) {
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay }} {...target}>
            <Card>
                <CardHeader className={action ? "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0" : undefined}>
                    <div className="flex min-w-0 flex-col gap-1.5">
                        <CardTitle>{title}</CardTitle>
                        {description && <CardDescription>{description}</CardDescription>}
                    </div>
                    {action}
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </motion.div>
    )
}

/**
 * Termos de uso e política de privacidade em Markdown: cada publicação é uma versão imutável que todos precisam
 * aceitar; histórico com o texto de cada versão. Só leitura: a vigente, sem edição.
 */
export function LegalTermsCard({ readOnly = false, options = {} }: { readOnly?: boolean; options?: TermosClientOptions }) {
    const query = useLegalOverview()
    useLegalRealtime()
    const [viewing, setViewing] = useState<number | null>(null)
    const textTarget = useTargetProps("termos.textos")
    const historyTarget = useTargetProps("termos.historico")
    const vigente = query.data?.vigente ?? null
    const description = vigente
        ? `Versão vigente: ${vigente.versao}, publicada em ${formatLegalDateTime(vigente.publicadoEm)}${vigente.publicadoPorNome ? ` por ${vigente.publicadoPorNome}` : ""}. Publicar gera uma nova versão e exige novo aceite de todos.`
        : (options.emptyDescription ?? "Nenhuma versão publicada: o cadastro de novos usuários fica fechado até a primeira publicação. Textos em Markdown.")

    return (
        <>
            <Section
                title="Termos de uso e política de privacidade"
                description={query.data ? description : undefined}
                delay={0.05}
                target={textTarget}
                action={options.ai && query.data ? <LegalAiButton readOnly={readOnly} vigente={vigente} /> : undefined}
            >
                <AnimatePresence mode="wait" initial={false}>
                    {query.isLoading ? (
                        <motion.div key="loading">
                            <Skeleton className="h-96 w-full" />
                        </motion.div>
                    ) : query.isError || !query.data ? (
                        <motion.div key="error">
                            <ErrorState title="Não foi possível carregar os termos" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                        </motion.div>
                    ) : (
                        <motion.div key={`ok-${vigente?.versao ?? 0}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                            {!readOnly ? (
                                <LegalTermsEditor key={vigente?.versao ?? 0} vigente={vigente} options={options} />
                            ) : vigente ? (
                                <LegalTexts termosDeUso={vigente.termosDeUso} politicaPrivacidade={vigente.politicaPrivacidade} />
                            ) : (
                                <p className="text-sm text-muted-foreground">Nenhuma versão publicada.</p>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </Section>
            {query.data && (
                <Section title="Histórico de versões" description="Versões publicadas não mudam; cada aceite registra a versão e a data/hora." delay={0.1} target={historyTarget}>
                    <LegalHistoryList historico={query.data.historico} vigente={vigente?.versao ?? null} onView={setViewing} />
                </Section>
            )}
            <LegalVersionModal versao={viewing} onClose={() => setViewing(null)} />
        </>
    )
}

/** Adaptador de cliente: o card dos termos no editor padrão. */
export function termosClient(options: TermosClientOptions = {}): IntegrationClientAdapter {
    return defineIntegrationClient({ id: TERMOS_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <LegalTermsCard readOnly={readOnly} options={options} /> })
}
