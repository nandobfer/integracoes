"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Bot, CheckCircle2, Loader2, Sparkles, User } from "lucide-react"
import { ErrorState } from "../../../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog"
import { Button } from "../../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog"
import { Skeleton } from "../../../../react/ui/skeleton"
import { LEGAL_AI_AGENT, LEGAL_AI_MAX_QUESTIONS, type LegalAiMessageDto, type LegalAiSessionDto, type LegalVersionDto } from "../../index"
import { LegalAiProposalReview } from "./LegalAiProposalReview"
import { LegalAiQuestion } from "./LegalAiQuestion"
import { useLegalAiActions, useLegalAiRealtime, useLegalAiState } from "./useLegalAi"

/**
 * Conversa com o Redator de termos ("Construir com IA"): a entrevista (uma pergunta por vez, "Não sei" em toda
 * pergunta), a espera com "Cancelar", o erro com "Tentar de novo" e a revisão da proposta (comparação, pendências,
 * publicar e descartar). O agente nunca publica: publicar é sempre o clique de quem conversa, com confirmação.
 */

function MessageLine({ message }: { message: LegalAiMessageDto }) {
    if (message.tipo === "pergunta" && message.pergunta)
        return (
            <li className="flex gap-2 text-sm">
                <Bot className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="text-foreground">{message.pergunta.pergunta}</span>
            </li>
        )
    if (message.tipo === "resposta" && message.resposta)
        return (
            <li className="flex gap-2 text-sm">
                <User className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                {message.resposta.naoSei ? (
                    <span className="rounded-sm bg-warning/15 px-1.5 text-xs font-medium leading-5 text-warning">Não sei</span>
                ) : (
                    <span className="text-foreground">{[message.resposta.rotulos.join(", "), message.resposta.texto].filter(Boolean).join(" — ")}</span>
                )}
            </li>
        )
    if (message.tipo === "comentario" || message.tipo === "proposta")
        return (
            <li className="flex gap-2 text-sm text-muted-foreground">
                <Bot className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{message.tipo === "proposta" ? `Proposta: ${message.texto ?? ""}` : message.texto}</span>
            </li>
        )
    if (message.tipo === "ajuste")
        return (
            <li className="flex gap-2 text-sm">
                <User className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="text-foreground">{message.texto}</span>
            </li>
        )
    return (
        <li className="text-xs text-destructive" role="note">
            {message.texto}
        </li>
    )
}

function Transcript({ session }: { session: LegalAiSessionDto }) {
    const shown = session.mensagens.filter((message) => !(message.tipo === "pergunta" && message.pergunta?.id === session.perguntaPendente?.id))
    if (!shown.length) return null
    return (
        <details className="group rounded-md border bg-muted/20 p-3" open={session.status !== "proposta"}>
            <summary className="cursor-pointer text-sm font-medium text-foreground">{`Conversa (${session.perguntasFeitas} de ${LEGAL_AI_MAX_QUESTIONS} perguntas)`}</summary>
            <ol className="mt-3 flex max-h-[28vh] flex-col gap-2 overflow-y-auto" aria-label="Mensagens da conversa">
                {shown.map((message) => (
                    <MessageLine key={message.id} message={message} />
                ))}
            </ol>
        </details>
    )
}

export interface LegalAiDialogProps {
    open: boolean
    onOpenChange(open: boolean): void
    vigente: LegalVersionDto | null
    /** Somente leitura: a conversa abre, mas publicar fica desabilitado com o motivo. */
    readOnlyReason?: string | null
}

export function LegalAiDialog({ open, onOpenChange, vigente, readOnlyReason = null }: LegalAiDialogProps) {
    const query = useLegalAiState(open)
    useLegalAiRealtime(open)
    const session = query.data?.sessao ?? null
    const { action, publish } = useLegalAiActions(session?.id ?? null)
    const [published, setPublished] = useState<number | null>(null)
    const [confirmDiscard, setConfirmDiscard] = useState(false)
    const reduce = useReducedMotion()
    const fade = reduce ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 1 }, transition: { duration: 0 } } : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.18 } }

    useEffect(() => {
        if (!open) setPublished(null)
    }, [open])

    const busy = action.isPending
    const step = published !== null ? "publicada" : query.isLoading ? "carregando" : query.isError || !query.data ? "falha" : !session ? "vazio" : session.status

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-6xl flex-col gap-4 overflow-hidden">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="size-4 text-primary" aria-hidden />
                        Construir com IA
                    </DialogTitle>
                    <DialogDescription>{`${LEGAL_AI_AGENT.label}: entrevista sobre o site e proposta dos termos de uso e da política de privacidade. Nada é publicado sem a sua confirmação.`}</DialogDescription>
                </DialogHeader>
                <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-1">
                    {session && step !== "publicada" && <Transcript session={session} />}
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={`${step}-${session?.perguntaPendente?.id ?? ""}-${session?.revisao ?? 0}`} {...fade} className="flex flex-col gap-4">
                            {step === "carregando" && <Skeleton className="h-64 w-full" />}
                            {step === "falha" && <ErrorState title="Não foi possível carregar a conversa" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />}
                            {step === "publicada" && (
                                <div className="flex flex-col items-start gap-3 rounded-md border p-4" role="status">
                                    <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                                        <CheckCircle2 className="size-4 text-success" aria-hidden />
                                        {`Versão ${published} publicada. Ela aparece no histórico como vigente.`}
                                    </p>
                                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                        Fechar
                                    </Button>
                                </div>
                            )}
                            {step === "vazio" && query.data && (
                                <div className="flex flex-col items-start gap-3 rounded-md border p-4">
                                    <p className="text-sm text-foreground">O agente lê a versão vigente e faz uma pergunta por vez sobre o site: o que ele faz, que dados coleta, cookies, compartilhamento, retenção, encarregado, contato e foro. Quando você não souber, escolha &ldquo;Não sei&rdquo;: vira uma pendência, sem nada inventado.</p>
                                    {!query.data.disponivel && (
                                        <p id="legal-ai-indisponivel" className="text-sm text-warning">
                                            {query.data.motivo}
                                        </p>
                                    )}
                                    <Button type="button" disabled={!query.data.disponivel || busy} aria-describedby={query.data.disponivel ? undefined : "legal-ai-indisponivel"} onClick={() => action.mutate({ kind: "comecar" })}>
                                        Começar entrevista
                                    </Button>
                                </div>
                            )}
                            {step === "pensando" && session && (
                                <div className="flex flex-col gap-3 rounded-md border p-4" role="status" aria-live="polite">
                                    <p className="flex items-center gap-2 text-sm text-foreground">
                                        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                                        {session.proposta ? "O agente está preparando a proposta atualizada…" : "O agente está preparando a próxima pergunta…"}
                                    </p>
                                    <Skeleton className="h-24 w-full" />
                                    <div>
                                        <Button type="button" variant="outline" disabled={busy} onClick={() => action.mutate({ kind: "cancelar" })}>
                                            Cancelar
                                        </Button>
                                    </div>
                                </div>
                            )}
                            {step === "aguardando" && session?.perguntaPendente && (
                                <div className="rounded-md border p-4">
                                    <LegalAiQuestion question={session.perguntaPendente} busy={busy} onSubmit={(answer) => action.mutate({ kind: "responder", perguntaId: session.perguntaPendente!.id, ...answer })} />
                                </div>
                            )}
                            {step === "erro" && session && (
                                <div className="flex flex-col items-start gap-3 rounded-md border border-destructive/40 p-4" role="alert">
                                    <p className="text-sm text-destructive">{session.erro ?? "Algo deu errado."}</p>
                                    <Button type="button" disabled={busy || !query.data?.disponivel} onClick={() => action.mutate({ kind: "tentar-de-novo" })}>
                                        Tentar de novo
                                    </Button>
                                    {!query.data?.disponivel && <p className="text-xs text-warning">{query.data?.motivo}</p>}
                                </div>
                            )}
                            {step === "proposta" && session?.proposta && (
                                <LegalAiProposalReview
                                    session={session}
                                    vigente={vigente}
                                    readOnlyReason={readOnlyReason}
                                    busy={busy}
                                    publishing={publish.isPending}
                                    onAnswerPendencies={(respostas) => action.mutate({ kind: "pendencias", respostas })}
                                    onAdjust={(pedido) => action.mutate({ kind: "ajuste", pedido })}
                                    onDiscard={() => action.mutate({ kind: "descartar" })}
                                    onPublish={(notas) =>
                                        void publish
                                            .mutateAsync({ revisao: session.revisao, notas })
                                            .then(({ versao }) => setPublished(versao))
                                            .catch(() => undefined)
                                    }
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>
                {session && step !== "proposta" && step !== "publicada" && (
                    <div className="flex justify-end border-t pt-3">
                        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setConfirmDiscard(true)}>
                            Descartar conversa
                        </Button>
                    </div>
                )}
                <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Descartar a conversa?</AlertDialogTitle>
                            <AlertDialogDescription>As respostas dadas até aqui saem desta conversa. Nenhuma versão é publicada.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Voltar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => action.mutate({ kind: "descartar" })}>Descartar</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </DialogContent>
        </Dialog>
    )
}
