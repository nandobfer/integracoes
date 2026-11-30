"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Archive, ArchiveRestore, ArrowLeft, Eye, FileText, RotateCcw, TriangleAlert } from "lucide-react"
import { EmptyState } from "../../../react/feedback/EmptyState"
import { ErrorState } from "../../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../react/ui/alert-dialog"
import { Badge } from "../../../react/ui/badge"
import { Button } from "../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardHeaderWithActions, CardTitle } from "../../../react/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../react/ui/dialog"
import { Skeleton } from "../../../react/ui/skeleton"
import { Switch } from "../../../react/ui/switch"
import type { GuideDetailDto } from "../index"
import { GuideEditor } from "./GuideEditor"
import { useActivateGuideVersion, useGuideDetail, useGuideStatus, useGuideVersion } from "./hooks"
import { formatGuideDateTime, Notice, useGuiasOptions } from "./options"

function Confirm({ open, onOpenChange, title, description, confirmLabel, danger, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; danger?: boolean; onConfirm: () => void }) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction className={danger ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined} onClick={onConfirm}>
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

/** Ativo (exige versão publicada), arquivar (com confirmação) e desarquivar. Guia inativo ou arquivado não aparece para ninguém. */
export function GuideStatusControls({ detail, canEdit }: { detail: GuideDetailDto; canEdit: boolean }) {
    const { texts } = useGuiasOptions()
    const status = useGuideStatus(detail.id)
    const [confirming, setConfirming] = useState(false)
    if (detail.arquivado) {
        return canEdit ? (
            <Button type="button" size="sm" variant="outline" disabled={status.isPending} onClick={() => status.mutate({ rev: detail.rev, arquivado: false })}>
                <ArchiveRestore aria-hidden />
                Desarquivar
            </Button>
        ) : null
    }
    return (
        <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm" title={detail.versaoAtiva == null ? "Publique para ativar" : undefined}>
                <Switch role="switch" aria-label="Ativo" checked={detail.ativo} disabled={!canEdit || detail.versaoAtiva == null || status.isPending} onCheckedChange={(checked) => status.mutate({ rev: detail.rev, ativo: checked })} />
                Ativo
                {detail.versaoAtiva == null && <span className="text-xs text-muted-foreground">Publique para ativar</span>}
            </label>
            {canEdit && (
                <>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(true)}>
                        <Archive aria-hidden />
                        Arquivar
                    </Button>
                    <Confirm
                        open={confirming}
                        onOpenChange={setConfirming}
                        title="Arquivar este guia?"
                        description={texts?.archiveDescription ?? "O guia some para todos e a tela fica livre para outro guia. As versões continuam no histórico."}
                        confirmLabel="Arquivar guia"
                        danger
                        onConfirm={() => {
                            setConfirming(false)
                            status.mutate({ rev: detail.rev, arquivado: true })
                        }}
                    />
                </>
            )}
        </div>
    )
}

/** Versões publicadas do guia: selo "Vigente", "Ver" e, para quem edita, "Tornar ativa" (auditado). */
export function GuideHistory({ detail, canEdit, onView }: { detail: GuideDetailDto; canEdit: boolean; onView: (versao: number) => void }) {
    const activate = useActivateGuideVersion(detail.id)
    const [target, setTarget] = useState<number | null>(null)
    if (!detail.historico.length) return <EmptyState icon={FileText} title="Nenhuma versão publicada" description="O guia só aparece na tela depois da primeira publicação." />
    return (
        <>
            <ul className="divide-y rounded-md border" aria-label="Versões publicadas">
                <AnimatePresence initial={false}>
                    {detail.historico.map((item) => (
                        <motion.li key={item.versao} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
                            <span className="flex min-w-0 flex-col">
                                <span className="flex items-center gap-2 font-medium">
                                    Versão {item.versao}
                                    {item.versao === detail.versaoAtiva && <Badge variant="success">Vigente</Badge>}
                                    {item.reexibir && <Badge variant="info">Mostrada de novo</Badge>}
                                </span>
                                <span className="truncate text-sm text-muted-foreground">
                                    {formatGuideDateTime(item.publicadoEm)}
                                    {item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : ""}
                                    {item.notas ? ` · ${item.notas}` : ""}
                                </span>
                            </span>
                            <span className="flex shrink-0 gap-2">
                                <Button type="button" size="sm" variant="ghost" aria-label={`Ver versão ${item.versao}`} onClick={() => onView(item.versao)}>
                                    <Eye aria-hidden />
                                    Ver
                                </Button>
                                {canEdit && item.versao !== detail.versaoAtiva && (
                                    <Button type="button" size="sm" variant="ghost" aria-label={`Tornar a versão ${item.versao} ativa`} onClick={() => setTarget(item.versao)}>
                                        <RotateCcw aria-hidden />
                                        Tornar ativa
                                    </Button>
                                )}
                            </span>
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
            <Confirm
                open={target !== null}
                onOpenChange={(open) => !open && setTarget(null)}
                title={`Tornar a versão ${target ?? ""} ativa?`}
                description="A tela passa a mostrar esta versão na próxima abertura do guia. Nenhuma versão nova é criada e quem já viu o guia não o vê de novo."
                confirmLabel="Tornar ativa"
                onConfirm={() => {
                    if (target) void activate.mutateAsync({ versao: target, rev: detail.rev }).then(() => setTarget(null), () => undefined)
                }}
            />
        </>
    )
}

/** "Ver" uma versão do histórico (somente leitura, pela prévia do app). */
export function GuideVersionModal({ guideId, rota, versao, onClose }: { guideId: string; rota: string; versao: number | null; onClose: () => void }) {
    const { ContentPreview } = useGuiasOptions()
    const query = useGuideVersion(guideId, versao)
    return (
        <Dialog open={versao !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{`Versão ${versao ?? ""}`}</DialogTitle>
                    {query.data?.notas ? <DialogDescription>{query.data.notas}</DialogDescription> : null}
                </DialogHeader>
                {query.isLoading ? (
                    <Skeleton className="h-48 w-full" />
                ) : query.isError || !query.data ? (
                    <ErrorState title="Não foi possível carregar a versão" onRetry={() => void query.refetch()} />
                ) : (
                    <ContentPreview rota={rota} content={query.data.conteudo} />
                )}
            </DialogContent>
        </Dialog>
    )
}

/** Um guia: situação, aviso de elemento não encontrado, editor (ou leitura), histórico e "Ver" de uma versão. */
export function GuideDetailView({ id, canEdit, onBack }: { id: string; canEdit: boolean; onBack: () => void }) {
    const { ContentPreview } = useGuiasOptions()
    const query = useGuideDetail(id)
    const [viewing, setViewing] = useState<number | null>(null)
    const detail = query.data

    return (
        <div className="flex flex-col gap-4">
            <div>
                <Button type="button" size="sm" variant="ghost" onClick={onBack}>
                    <ArrowLeft aria-hidden />
                    Todos os guias
                </Button>
            </div>
            <AnimatePresence mode="wait" initial={false}>
                {query.isLoading ? (
                    <motion.div key="loading">
                        <Skeleton className="h-80 w-full" />
                    </motion.div>
                ) : query.isError || !detail ? (
                    <motion.div key="error">
                        <ErrorState title="Não foi possível carregar o guia" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                    </motion.div>
                ) : (
                    <motion.div key={`ok-${detail.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4">
                        <Card>
                            <CardHeaderWithActions actions={<GuideStatusControls detail={detail} canEdit={canEdit} />}>
                                <CardTitle>{detail.vigente?.conteudo.titulo ?? detail.rascunho?.titulo ?? detail.rotaTitulo}</CardTitle>
                                <CardDescription>{`${detail.rotaTitulo} · ${detail.rota}`}</CardDescription>
                            </CardHeaderWithActions>
                            <CardContent>
                                <AnimatePresence initial={false}>
                                    {detail.alvosAusentes.length > 0 && (
                                        <motion.div key="ausentes" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-3 overflow-hidden">
                                            <Notice title="Elemento não encontrado na última verificação">
                                                <ul className="mt-1 list-disc pl-5">
                                                    {detail.alvosAusentes.map((item) => (
                                                        <li key={item.alvo}>
                                                            <TriangleAlert className="mr-1 inline h-3 w-3" aria-hidden />
                                                            {item.caminho}
                                                            {item.passos.length ? ` (passo ${item.passos.join(", ")})` : ""} — visto {item.vezes} vez(es)
                                                        </li>
                                                    ))}
                                                </ul>
                                            </Notice>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                {canEdit && !detail.arquivado ? (
                                    <GuideEditor key={detail.id} detail={detail} />
                                ) : detail.vigente || detail.rascunho ? (
                                    <ContentPreview rota={detail.rota} content={(detail.vigente?.conteudo ?? detail.rascunho)!} />
                                ) : null}
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Histórico de versões</CardTitle>
                                <CardDescription>Versões publicadas não mudam. Tornar ativa reativa a versão sem criar outra e não mostra o guia de novo a quem já viu.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <GuideHistory detail={detail} canEdit={canEdit && !detail.arquivado} onView={setViewing} />
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
            {detail && <GuideVersionModal guideId={detail.id} rota={detail.rota} versao={viewing} onClose={() => setViewing(null)} />}
        </div>
    )
}
