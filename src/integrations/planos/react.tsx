"use client"

import { useEffect, useState, type ComponentType } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { FileText, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ZodType } from "zod"
import type { ApiResponse } from "../../core/api-types"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { useSectionDraft } from "../../react/central/detail/section-draft"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { useTargetProps } from "../../react/provider"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { IconAction } from "../../react/ui/icon-action"
import { Skeleton } from "../../react/ui/skeleton"
import { SortableList, type DragHandleProps } from "../../react/ui/sortable-list"
import { Switch } from "../../react/ui/switch"
import { PLANOS_INTEGRATION_ID, PLAN_DEFAULT_LOCKED_MESSAGE, PLANS_UPDATED_EVENT, reorderPlans, upsertPlan, type PlanBase, type PlansSettingsDto } from "./index"

/**
 * Telas dos Planos: a lista (ordem = ordem de exibição) com adicionar, editar, ativar/inativar, reordenar arrastando e
 * excluir, gravada inteira pelo rodapé único "Desfazer"/"Salvar" da página (rascunho de card). O app injeta o
 * formulário de um plano, o resumo da linha, os campos extras (ex.: limiares) e um rodapé próprio (ex.: produtos no
 * gateway).
 */

type Extras = Record<string, unknown>

/** Formulário de um plano (modal): novo (`isNew`) ou edição; o salvar da lista é que grava. `plan: null` fecha. */
export type PlanFormComponent<P extends PlanBase> = ComponentType<{ plan: P | null; isNew: boolean; isCurrentDefault: boolean; onClose: () => void; onSubmit: (plan: P) => void }>
/** Campos extras da lista (fazem parte do mesmo rascunho). */
export type PlanExtrasComponent = ComponentType<{ value: Extras; onChange: (value: Extras) => void; disabled: boolean }>
/** Guarda de saída com alterações não salvas do app. */
export type PlansUnsavedGuard = ComponentType<{ dirty: boolean; enabled: boolean; onDiscard: () => void; onSave: () => Promise<boolean> }>

export interface PlanosClientTexts {
    title?: string
    description?: string
    emptyDescription?: string
    reorderTooltip?: string
}

export interface PlanosClientOptions<P extends PlanBase = PlanBase> {
    /** Schema da gravação (`plansUpdateSchemaFor`), o mesmo da API. */
    updateSchema: ZodType
    emptyPlan(id: string): P
    /** Segunda linha da linha do plano (ex.: preço e benefícios). */
    summary(plan: P): string
    PlanForm: PlanFormComponent<P>
    Extras?: PlanExtrasComponent
    /** Abaixo da lista, no mesmo card (ex.: produtos no gateway). */
    Footer?: ComponentType<{ canEdit: boolean }>
    UnsavedGuard?: PlansUnsavedGuard
    texts?: PlanosClientTexts
}

export const plansKeys = { all: ["plans"] as const, settings: () => ["plans", "settings"] as const }
const BASE = "/integrations/planos/settings"

export function usePlansSettings(enabled = true) {
    return useQuery({ queryKey: plansKeys.settings(), enabled, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<PlansSettingsDto>>(BASE)).data) })
}

export function useSavePlans() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (input: Record<string, unknown>) => unwrapApi((await integrationsApi().put<ApiResponse<PlansSettingsDto>>(BASE, input)).data),
        onSuccess: (data) => {
            toast.success("Planos salvos")
            queryClient.setQueryData(plansKeys.settings(), data)
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível salvar os planos"))
            void queryClient.invalidateQueries({ queryKey: plansKeys.all })
        },
    })
}

/** Planos salvos por outra pessoa: o card recarrega a lista. */
export function usePlansRealtime(enabled = true) {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const name = integrationDebugChannel(PLANOS_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refresh = () => void queryClient.invalidateQueries({ queryKey: plansKeys.all })
        channel.bind(PLANS_UPDATED_EVENT, refresh)
        return () => {
            channel.unbind(PLANS_UPDATED_EVENT, refresh)
            releaseChannel(name)
        }
    }, [enabled, queryClient])
}

const extrasOf = (settings: PlansSettingsDto): Extras => {
    const { planos: _planos, version: _version, ...extras } = settings
    void _planos
    void _version
    return extras
}

/** Linha de um plano: nome, resumo, selos e, com edição, ativo/inativo, editar e excluir. O padrão não sai nem desativa. */
export function PlanRow<P extends PlanBase>({ plan, summary, drag, canEdit, canRemove, onToggle, onEdit, onRemove }: { plan: P; summary: string; drag?: DragHandleProps; canEdit: boolean; canRemove: boolean; onToggle: (ativo: boolean) => void; onEdit: () => void; onRemove: () => void }) {
    const locked = plan.padrao
    return (
        <div className="flex items-center gap-3 rounded-md border bg-card p-3 max-sm:flex-wrap" data-testid="plan-row">
            {drag?.handle}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="break-words sm:truncate">{plan.nome}</span>
                    {plan.padrao && <Badge variant="info">Plano padrão</Badge>}
                    {plan.destaque && <Badge variant="secondary">Mais escolhido</Badge>}
                    {!plan.ativo && <Badge variant="outline">Inativo</Badge>}
                </span>
                <span className="text-sm text-muted-foreground">{summary}</span>
            </div>
            {canEdit && (
                <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-end" data-testid="plan-row-actions">
                    <Switch role="switch" aria-label={locked ? PLAN_DEFAULT_LOCKED_MESSAGE : `Plano ${plan.nome} ativo`} checked={plan.ativo} disabled={locked} onCheckedChange={onToggle} />
                    <IconAction icon={Pencil} label={`Editar o plano ${plan.nome}`} onClick={onEdit} />
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={locked ? PLAN_DEFAULT_LOCKED_MESSAGE : canRemove ? `Excluir o plano ${plan.nome}` : "Mantenha ao menos um plano"}
                        disabled={!canRemove || locked}
                        onClick={onRemove}
                    >
                        <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                </div>
            )}
        </div>
    )
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `plano-${Date.now()}`)

/**
 * Lista de planos (ordem = ordem de exibição): adicionar, editar, ativar/inativar, reordenar e excluir. Grava a lista
 * inteira (ao menos um plano) pelo rodapé único "Desfazer"/"Salvar" da página da integração. Sem edição, só a leitura.
 */
export function PlansEditor({ settings, canEdit, options }: { settings: PlansSettingsDto; canEdit: boolean; options: PlanosClientOptions }) {
    const save = useSavePlans()
    const [planos, setPlanos] = useState<PlanBase[]>(settings.planos)
    const [extras, setExtras] = useState<Extras>(() => extrasOf(settings))
    const [editing, setEditing] = useState<{ plan: PlanBase; isNew: boolean } | null>(null)
    const [removing, setRemoving] = useState<PlanBase | null>(null)
    const [error, setError] = useState<string | null>(null)
    const dirty = JSON.stringify(planos) !== JSON.stringify(settings.planos) || JSON.stringify(extras) !== JSON.stringify(extrasOf(settings))
    const { PlanForm, Extras: ExtrasFields, UnsavedGuard: Guard } = options

    const persist = async (): Promise<boolean> => {
        const parsed = options.updateSchema.safeParse({ planos, ...extras, version: settings.version })
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Revise os planos")
            return false
        }
        setError(null)
        try {
            await save.mutateAsync(parsed.data as Record<string, unknown>)
            return true
        } catch {
            return false
        }
    }
    const undo = () => {
        setPlanos(settings.planos)
        setExtras(extrasOf(settings))
        setError(null)
    }
    useSectionDraft({ dirty, pending: save.isPending, save: persist, undo })
    const addPlan = () => setEditing({ plan: options.emptyPlan(newId()), isNew: true })

    const row = (plan: PlanBase, drag?: DragHandleProps) => (
        <PlanRow
            plan={plan}
            summary={options.summary(plan)}
            drag={drag}
            canEdit={canEdit}
            canRemove={planos.length > 1}
            onToggle={(ativo) => setPlanos((list) => list.map((item) => (item.id === plan.id ? { ...item, ativo } : item)))}
            onEdit={() => setEditing({ plan, isNew: false })}
            onRemove={() => setRemoving(plan)}
        />
    )

    return (
        <div className="flex flex-col gap-4">
            {planos.length === 0 ? (
                <EmptyState icon={FileText} title="Nenhum plano cadastrado" description={options.texts?.emptyDescription ?? "Sem planos ativos, a seção Planos não aparece na página de apresentação."}>
                    {canEdit && (
                        <Button type="button" onClick={addPlan}>
                            <Plus aria-hidden />
                            Adicionar plano
                        </Button>
                    )}
                </EmptyState>
            ) : canEdit ? (
                <SortableList
                    items={planos}
                    getId={(plan) => plan.id}
                    label="Planos"
                    handleLabel={(plan) => `Arrastar o plano ${plan.nome}`}
                    handleTooltip={options.texts?.reorderTooltip ?? "Arraste para mudar a ordem de exibição"}
                    onReorder={(ids) => setPlanos((list) => reorderPlans(list, ids))}
                    renderItem={(plan, drag) => row(plan, drag)}
                />
            ) : (
                <ul className="flex flex-col gap-2" aria-label="Planos">
                    {planos.map((plan) => (
                        <li key={plan.id}>{row(plan)}</li>
                    ))}
                </ul>
            )}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            {canEdit && planos.length > 0 && (
                <div className="flex">
                    <Button type="button" variant="outline" onClick={addPlan}>
                        <Plus aria-hidden />
                        Adicionar plano
                    </Button>
                </div>
            )}
            {ExtrasFields && <ExtrasFields value={extras} onChange={setExtras} disabled={!canEdit} />}
            <PlanForm
                plan={editing?.plan ?? null}
                isNew={editing?.isNew ?? false}
                isCurrentDefault={Boolean(editing && planos.find((item) => item.id === editing.plan.id)?.padrao)}
                onClose={() => setEditing(null)}
                onSubmit={(plan) => {
                    setPlanos((list) => upsertPlan(list, plan))
                    setEditing(null)
                }}
            />
            <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir plano?</AlertDialogTitle>
                        <AlertDialogDescription>{`O plano ${removing?.nome ?? ""} sai da lista. A exclusão só vale ao salvar.`}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                setPlanos((list) => list.filter((item) => item.id !== removing?.id))
                                setRemoving(null)
                            }}
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            {Guard && <Guard dirty={dirty} enabled={canEdit} onDiscard={undo} onSave={persist} />}
        </div>
    )
}

/** Card dos planos: carregando, erro com "Tentar novamente", a lista e o rodapé do app. */
export function PlansCard({ readOnly = false, options }: { readOnly?: boolean; options: PlanosClientOptions }) {
    const query = usePlansSettings()
    usePlansRealtime()
    const target = useTargetProps("planos.lista")
    const canEdit = !readOnly
    const Footer = options.Footer
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.05 }} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>{options.texts?.title ?? "Planos"}</CardTitle>
                    <CardDescription>{options.texts?.description ?? "Preço, período e benefícios de cada plano. Só os ativos aparecem, nesta ordem."}</CardDescription>
                </CardHeader>
                <CardContent>
                    <AnimatePresence mode="wait" initial={false}>
                        {query.isLoading ? (
                            <motion.div key="loading">
                                <Skeleton className="h-48 w-full" />
                            </motion.div>
                        ) : query.isError || !query.data ? (
                            <motion.div key="error">
                                <ErrorState title="Não foi possível carregar os planos" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                            </motion.div>
                        ) : (
                            <motion.div key={`ok-${query.data.version}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                                <PlansEditor key={query.data.version} settings={query.data} canEdit={canEdit} options={options} />
                                {Footer && (
                                    <div className="mt-4 border-t pt-4">
                                        <Footer canEdit={canEdit} />
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </CardContent>
            </Card>
        </motion.div>
    )
}

/** Adaptador de cliente: o card dos planos no editor padrão (o rodapé da página grava a lista). */
export function planosClient<P extends PlanBase>(options: PlanosClientOptions<P>): IntegrationClientAdapter {
    return defineIntegrationClient({ id: PLANOS_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <PlansCard readOnly={readOnly} options={options as unknown as PlanosClientOptions} /> })
}
