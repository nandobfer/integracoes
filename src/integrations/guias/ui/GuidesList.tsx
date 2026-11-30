"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronRight, FileText, Plus, TriangleAlert } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { EmptyState } from "../../../react/feedback/EmptyState"
import { ErrorState } from "../../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../../react/runtime"
import { Badge } from "../../../react/ui/badge"
import { Button } from "../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeaderWithActions, CardTitle } from "../../../react/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../react/ui/dialog"
import { Input } from "../../../react/ui/input"
import { Label } from "../../../react/ui/label"
import { OptionTabs } from "../../../react/ui/option-tabs"
import { SearchPicker } from "../../../react/ui/search-picker"
import { Skeleton } from "../../../react/ui/skeleton"
import { GUIDE_LIMITS, guideRouteOptionLabel, type GuideRouteOptionDto, type GuideSituation } from "../index"
import { useCreateGuide, useGuideRoutes, useGuidesList } from "./hooks"
import { formatGuideDateTime, Notice, useGuiasOptions } from "./options"

const FILTERS: { value: GuideSituation; label: string }[] = [
    { value: "todos", label: "Todos" },
    { value: "ativos", label: "Ativos" },
    { value: "inativos", label: "Inativos" },
    { value: "arquivados", label: "Arquivados" },
]

type NewGuideValues = { rota: string; titulo: string }

/** Novo guia: a tela vem do seletor com busca (catálogo do app); uma tela só tem um guia. */
export function NewGuideDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: (id: string) => void }) {
    const { schemas } = useGuiasOptions()
    const routes = useGuideRoutes(open)
    const create = useCreateGuide()
    const form = useForm<NewGuideValues>({ resolver: zodResolver(schemas.guideCreateSchema), mode: "onChange", defaultValues: { rota: "", titulo: "" } })
    const errors = form.formState.errors

    const submit = form.handleSubmit(async (values) => {
        const created = await create.mutateAsync(values).catch(() => null)
        if (!created) return
        form.reset()
        onOpenChange(false)
        onCreated(created.id)
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Novo guia</DialogTitle>
                    <DialogDescription>Escolha a tela. O guia nasce inativo, com um rascunho para você editar e publicar.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4">
                    <Controller
                        control={form.control}
                        name="rota"
                        render={({ field }) => {
                            const chosen = routes.data?.find((item) => item.padrao === field.value)
                            return (
                                <div className="space-y-2">
                                    <Label htmlFor="guide-new-route">Tela</Label>
                                    <SearchPicker<GuideRouteOptionDto>
                                        trigger={
                                            <Button id="guide-new-route" type="button" variant="outline" className="w-full justify-between font-normal" aria-invalid={Boolean(errors.rota) || undefined}>
                                                <span className="truncate">{chosen ? guideRouteOptionLabel(chosen) : "Digite para buscar a tela"}</span>
                                            </Button>
                                        }
                                        items={routes.data ?? []}
                                        getKey={(route) => route.padrao}
                                        searchKeys={["titulo", "padrao"]}
                                        renderItem={(route) => (
                                            <span className="flex min-w-0 flex-col">
                                                <span className="truncate">{guideRouteOptionLabel(route)}</span>
                                                <span className="truncate text-xs text-muted-foreground">{route.guiaId ? "Já tem guia" : route.padrao}</span>
                                            </span>
                                        )}
                                        disabledReason={(route) => (route.guiaId ? "Já tem guia" : false)}
                                        onPick={(route) => {
                                            field.onChange(route.padrao)
                                            if (!form.getValues("titulo")) form.setValue("titulo", route.titulo, { shouldValidate: true })
                                        }}
                                        loading={routes.isLoading}
                                        searchLabel="Buscar a tela"
                                        listLabel="Telas"
                                        emptyText="Nenhuma tela disponível"
                                        emptySearchText="Nenhuma tela encontrada"
                                    />
                                    {errors.rota?.message && <p className="text-xs text-destructive">{errors.rota.message}</p>}
                                </div>
                            )
                        }}
                    />
                    <div className="space-y-2">
                        <Label htmlFor="guide-new-title">Título do guia</Label>
                        <Input id="guide-new-title" maxLength={GUIDE_LIMITS.tituloGuia} aria-invalid={Boolean(errors.titulo) || undefined} {...form.register("titulo")} />
                        {errors.titulo?.message && <p className="text-xs text-destructive">{errors.titulo.message}</p>}
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="button" disabled={create.isPending} onClick={() => void submit()}>
                        {create.isPending ? "Criando…" : "Criar guia"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/** Lista dos guias: tela, título, ativo, versão vigente, publicação e o aviso de elemento não encontrado. */
export function GuidesList({ situacao, onSituacao, canEdit, onOpen }: { situacao: GuideSituation; onSituacao: (situacao: GuideSituation) => void; canEdit: boolean; onOpen: (id: string) => void }) {
    const { texts } = useGuiasOptions()
    const query = useGuidesList(situacao)
    const [creating, setCreating] = useState(false)
    const guides = query.data?.guias ?? []
    const newButton = (
        <Button type="button" size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            Novo guia
        </Button>
    )

    return (
        <Card>
            <CardHeaderWithActions actions={canEdit ? newButton : undefined}>
                <CardTitle>{texts?.title ?? "Guias de primeiros passos"}</CardTitle>
                <CardDescription>{texts?.description ?? "Cada tela pode ter um guia, mostrado na primeira visita de cada pessoa, com os elementos realçados."}</CardDescription>
            </CardHeaderWithActions>
            <CardContent>
                <div className="flex flex-col gap-3">
                    {query.data?.aviso && <Notice title="Guias de fábrica">{query.data.aviso}</Notice>}
                    <OptionTabs options={FILTERS} value={situacao} onChange={onSituacao} aria-label="Situação dos guias" size="sm" />
                    <AnimatePresence mode="wait" initial={false}>
                        {query.isLoading ? (
                            <motion.div key="loading" className="space-y-2">
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                            </motion.div>
                        ) : query.isError ? (
                            <motion.div key="error">
                                <ErrorState title="Não foi possível carregar os guias" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                            </motion.div>
                        ) : guides.length === 0 ? (
                            <motion.div key="empty">
                                <EmptyState icon={FileText} title="Nenhum guia aqui" description={canEdit ? "Crie um guia escolhendo a tela." : "Nenhum guia nesta situação."}>
                                    {canEdit && newButton}
                                </EmptyState>
                            </motion.div>
                        ) : (
                            <motion.ul key={`lista-${situacao}`} className="divide-y rounded-md border" aria-label="Guias" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                {guides.map((guide) => (
                                    <motion.li key={guide.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                        <button type="button" onClick={() => onOpen(guide.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                                            <span className="flex min-w-0 flex-1 flex-col">
                                                <span className="flex flex-wrap items-center gap-2 font-medium">
                                                    {guide.titulo}
                                                    {guide.arquivado ? <Badge variant="outline">Arquivado</Badge> : guide.ativo ? <Badge variant="success">Ativo</Badge> : <Badge variant="outline">Inativo</Badge>}
                                                    {guide.alvosAusentes > 0 && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <TriangleAlert className="h-3 w-3 text-yellow-600" aria-hidden />
                                                            <Badge variant="warning">Elemento não encontrado</Badge>
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="truncate text-sm text-muted-foreground">
                                                    {guide.rota} · {guide.rotaTitulo}
                                                    {guide.versaoAtiva ? ` · versão ${guide.versaoAtiva}` : " · sem versão publicada"}
                                                    {guide.publicadoEm ? ` · ${formatGuideDateTime(guide.publicadoEm)}` : ""}
                                                    {guide.publicadoPorNome ? ` por ${guide.publicadoPorNome}` : ""}
                                                </span>
                                            </span>
                                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                                        </button>
                                    </motion.li>
                                ))}
                            </motion.ul>
                        )}
                    </AnimatePresence>
                </div>
            </CardContent>
            <NewGuideDialog open={creating} onOpenChange={setCreating} onCreated={onOpen} />
        </Card>
    )
}
