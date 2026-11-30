"use client"

import { useEffect, useId, useState } from "react"
import { AlertTriangle, Send, Undo2, Users } from "lucide-react"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { apiErrorMessage } from "../../../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog"
import { Button } from "../../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../react/ui/dialog"
import { Input } from "../../../../react/ui/input"
import { Label } from "../../../../react/ui/label"
import { Skeleton } from "../../../../react/ui/skeleton"
import { LANDING_PUBLISH_NOTES_MAX } from "../../editor-contract"
import { landingEditorApi, landingEditorKeys, useLandingDraftSummary } from "./api"
import { useLandingEditor } from "./controller"

/** Quem mais está no editor (presença), para a confirmação de publicar e de descartar. */
function OthersNotice({ others }: { others: string[] }) {
    if (!others.length) return null
    return (
        <p className="flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-sm text-foreground">
            <Users aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>Também estão no editor: {others.join(", ")}. Elas serão avisadas.</span>
        </p>
    )
}

/** "Publicar nova versão": resumo do que muda, número da versão, resumo opcional e confirmação. */
export function PublishDialog({ open, onOpenChange, others }: { open: boolean; onOpenChange(open: boolean): void; others: string[] }) {
    const editor = useLandingEditor()
    const queryClient = useQueryClient()
    const notesId = useId()
    const [notas, setNotas] = useState("")
    const [publishing, setPublishing] = useState(false)
    const ready = open && editor.saveStatus === "salvo"
    const summary = useLandingDraftSummary(editor.revisao, ready)

    useEffect(() => {
        if (open) {
            setNotas("")
            if (editor.saveStatus !== "salvo") editor.retrySave()
        }
        // Abrir a confirmação força o salvamento pendente (o que se publica é o rascunho gravado).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    const unchanged = summary.data?.texto === "Sem alterações"
    const publish = async () => {
        setPublishing(true)
        try {
            const { versao } = await landingEditorApi.publish({ revisao: editor.revisao, notas: notas.trim() })
            toast.success(`Versão ${versao} publicada. A página de apresentação já mudou.`)
            onOpenChange(false)
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.all })
        } catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão."))
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.summary(editor.revisao) })
        } finally {
            setPublishing(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(next) => !publishing && onOpenChange(next)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Publicar nova versão?</DialogTitle>
                    <DialogDescription>{summary.data ? `A página de apresentação passa a usar a versão ${summary.data.proximaVersao} na hora. Versões publicadas não mudam e podem ser restauradas depois.` : "Conferindo o rascunho…"}</DialogDescription>
                </DialogHeader>
                {!ready || summary.isLoading ? (
                    <Skeleton className="h-16 w-full" />
                ) : summary.isError ? (
                    <p role="alert" className="text-sm text-destructive">
                        {apiErrorMessage(summary.error, "Não foi possível resumir o rascunho.")}
                    </p>
                ) : (
                    <div className="flex flex-col gap-3">
                        <p className="rounded-md bg-muted px-3 py-2 text-sm" data-testid="landing-publish-summary">
                            {summary.data?.texto}
                        </p>
                        {summary.data?.avisos.map((aviso) => (
                            <p key={aviso} className="flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-sm">
                                <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                                {aviso}
                            </p>
                        ))}
                        <OthersNotice others={others} />
                        {unchanged ? (
                            <p role="alert" className="text-sm text-destructive">
                                O conteúdo é igual ao da versão vigente.
                            </p>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor={notesId}>Resumo das mudanças (opcional)</Label>
                                <Input id={notesId} value={notas} maxLength={LANDING_PUBLISH_NOTES_MAX} onChange={(event) => setNotas(event.target.value)} />
                            </div>
                        )}
                    </div>
                )}
                <DialogFooter>
                    <Button type="button" variant="outline" disabled={publishing} onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="button" disabled={!ready || !summary.data || unchanged || publishing} onClick={() => void publish()}>
                        <Send aria-hidden />
                        {publishing ? "Publicando…" : summary.data ? `Publicar versão ${summary.data.proximaVersao}` : "Publicar"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/** "Descartar o rascunho": volta à versão vigente (com confirmação e a lista de quem está editando). */
export function DiscardDialog({ open, onOpenChange, others }: { open: boolean; onOpenChange(open: boolean): void; others: string[] }) {
    const editor = useLandingEditor()
    const queryClient = useQueryClient()
    const [busy, setBusy] = useState(false)
    const discard = async () => {
        setBusy(true)
        try {
            const draft = await landingEditorApi.discard()
            editor.resetDraft({ documento: draft.documento, revisao: draft.revisao })
            toast.success(editor.state.vigente ? `Rascunho descartado: voltou à versão ${editor.state.vigente.versao}.` : "Rascunho descartado: voltou ao conteúdo de fábrica.")
            onOpenChange(false)
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() })
        } catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível descartar o rascunho."))
        } finally {
            setBusy(false)
        }
    }
    return (
        <AlertDialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Descartar o rascunho?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {editor.state.vigente ? `As alterações não publicadas se perdem e o rascunho volta à versão ${editor.state.vigente.versao}.` : "As alterações não publicadas se perdem e o rascunho volta ao conteúdo de fábrica."} Isso não pode ser desfeito.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <OthersNotice others={others} />
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        disabled={busy}
                        onClick={(event) => {
                            event.preventDefault()
                            void discard()
                        }}
                    >
                        <Undo2 aria-hidden />
                        {busy ? "Descartando…" : "Descartar"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
