"use client"

import { useId, useMemo, useState } from "react"
import { AlertTriangle, CheckCircle2 } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog"
import { Button } from "../../../../react/ui/button"
import { Input } from "../../../../react/ui/input"
import { Label } from "../../../../react/ui/label"
import { OptionTabs } from "../../../../react/ui/option-tabs"
import { Textarea } from "../../../../react/ui/textarea"
import { LEGAL_AI_DONT_KNOW_ID, LEGAL_AI_REQUEST_MAX, LEGAL_AI_TOPIC_LABELS, LEGAL_NOTES_MAX, type LegalAiPendingDto, type LegalAiQuestionDto, type LegalAiSessionDto, type LegalVersionDto } from "../../index"
import { MarkdownText } from "../markdown"
import { LegalAiQuestion, type LegalAiQuestionAnswer } from "./LegalAiQuestion"

/**
 * Revisão da proposta do Redator de termos: resumo das mudanças, pendências (cada uma com "Responder": a pergunta de
 * origem de novo, ou texto quando o agente a declarou), a comparação lado a lado com a vigente (abas Termos de uso |
 * Política de privacidade) e as ações. Publicar fica desabilitado com o motivo visível enquanto houver pendência (decisão
 * do dono, 01/12/2026), com texto igual à vigente ou sem permissão; sempre com confirmação.
 */

export interface LegalAiProposalReviewProps {
    session: LegalAiSessionDto
    vigente: LegalVersionDto | null
    /** Motivo de não poder publicar por permissão (somente leitura). */
    readOnlyReason?: string | null
    busy?: boolean
    publishing?: boolean
    onAnswerPendencies(respostas: { pendenciaId: string; opcoes: string[]; texto: string }[]): void
    onAdjust(pedido: string): void
    onDiscard(): void
    onPublish(notas: string): void
}

const notesFrom = (resumo: string[]) => resumo.join("; ").slice(0, LEGAL_NOTES_MAX)

function originQuestion(session: LegalAiSessionDto, pending: LegalAiPendingDto): LegalAiQuestionDto | null {
    if (pending.origem !== "nao-sei" || !pending.perguntaId) return null
    return session.mensagens.find((message) => message.pergunta?.id === pending.perguntaId)?.pergunta ?? null
}

function answerLabel(question: LegalAiQuestionDto | null, answer: LegalAiQuestionAnswer): string {
    if (answer.opcoes.includes(LEGAL_AI_DONT_KNOW_ID)) return "Não sei (continua pendente)"
    const labels = question ? answer.opcoes.map((id) => question.opcoes.find((option) => option.id === id)?.rotulo ?? id) : []
    return [labels.join(", "), answer.texto].filter(Boolean).join(" — ")
}

function PendingItem({ session, pending, answer, busy, onAnswer }: { session: LegalAiSessionDto; pending: LegalAiPendingDto; answer: LegalAiQuestionAnswer | undefined; busy: boolean; onAnswer: (answer: LegalAiQuestionAnswer | undefined) => void }) {
    const ids = useId()
    const [open, setOpen] = useState(false)
    const [texto, setTexto] = useState("")
    const question = originQuestion(session, pending)
    return (
        <li className="flex flex-col gap-2 rounded-md border border-warning/40 bg-warning/5 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-xs font-medium text-muted-foreground">
                        {LEGAL_AI_TOPIC_LABELS[pending.tema]} · {pending.origem === "nao-sei" ? "respondido com \"Não sei\"" : "apontada pelo agente"}
                    </span>
                    <span className="text-sm text-foreground">{pending.descricao}</span>
                    {answer && <span className="text-xs text-foreground">Resposta pronta: {answerLabel(question, answer)}</span>}
                </span>
                {!open && (
                    <Button type="button" size="sm" variant="outline" disabled={busy} aria-label={`Responder: ${pending.descricao}`} onClick={() => setOpen(true)}>
                        {answer ? "Editar resposta" : "Responder"}
                    </Button>
                )}
            </div>
            {open &&
                (question ? (
                    <LegalAiQuestion
                        question={question}
                        busy={busy}
                        submitLabel="Guardar resposta"
                        onSubmit={(value) => {
                            onAnswer(value)
                            setOpen(false)
                        }}
                    />
                ) : (
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={`${ids}-texto`}>Sua resposta</Label>
                        <Textarea id={`${ids}-texto`} rows={3} maxLength={2000} value={texto} onChange={(event) => setTexto(event.target.value)} autoFocus />
                        <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                disabled={!texto.trim()}
                                onClick={() => {
                                    onAnswer({ opcoes: [], texto: texto.trim() })
                                    setOpen(false)
                                }}
                            >
                                Guardar resposta
                            </Button>
                        </div>
                    </div>
                ))}
        </li>
    )
}

export function LegalAiProposalReview({ session, vigente, readOnlyReason = null, busy = false, publishing = false, onAnswerPendencies, onAdjust, onDiscard, onPublish }: LegalAiProposalReviewProps) {
    const ids = useId()
    const proposta = session.proposta!
    const [doc, setDoc] = useState<"termos" | "privacidade">("termos")
    const [notas, setNotas] = useState(() => notesFrom(proposta.resumo))
    const [pedido, setPedido] = useState("")
    const [answers, setAnswers] = useState<Record<string, LegalAiQuestionAnswer>>({})
    const [confirmPublish, setConfirmPublish] = useState(false)
    const [confirmDiscard, setConfirmDiscard] = useState(false)
    const ready = useMemo(() => Object.entries(answers), [answers])
    const publishBlock = readOnlyReason ?? proposta.motivo
    const reasonId = `${ids}-motivo-publicar`
    const working = busy || publishing

    return (
        <div className="flex flex-col gap-5">
            <section aria-labelledby={`${ids}-resumo`} className="flex flex-col gap-2">
                <h3 id={`${ids}-resumo`} className="text-sm font-semibold text-foreground">
                    Resumo das mudanças
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
                    {proposta.resumo.map((item, index) => (
                        <li key={index}>{item}</li>
                    ))}
                </ul>
            </section>

            {proposta.pendencias.length > 0 ? (
                <section aria-labelledby={`${ids}-pendencias`} className="flex flex-col gap-2">
                    <h3 id={`${ids}-pendencias`} className="flex items-center gap-2 text-sm font-semibold text-warning">
                        <AlertTriangle className="size-4" aria-hidden />
                        {proposta.pendencias.length === 1 ? "1 pendência" : `${proposta.pendencias.length} pendências`}
                    </h3>
                    <p className="text-sm text-muted-foreground">O agente não inventa o que ninguém soube responder. Responda cada pendência e atualize a proposta para poder publicar.</p>
                    <ul className="flex flex-col gap-2">
                        {proposta.pendencias.map((pending) => (
                            <PendingItem
                                key={pending.id}
                                session={session}
                                pending={pending}
                                answer={answers[pending.id]}
                                busy={working}
                                onAnswer={(value) =>
                                    setAnswers((current) => {
                                        const next = { ...current }
                                        if (value) next[pending.id] = value
                                        else delete next[pending.id]
                                        return next
                                    })
                                }
                            />
                        ))}
                    </ul>
                    <div className="flex justify-end">
                        <Button type="button" disabled={!ready.length || working} onClick={() => onAnswerPendencies(ready.map(([pendenciaId, value]) => ({ pendenciaId, opcoes: value.opcoes, texto: value.texto })))}>
                            {ready.length ? `Atualizar proposta (${ready.length} ${ready.length === 1 ? "resposta" : "respostas"})` : "Atualizar proposta"}
                        </Button>
                    </div>
                </section>
            ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                    Nenhuma pendência.
                </p>
            )}

            <section aria-labelledby={`${ids}-comparacao`} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id={`${ids}-comparacao`} className="text-sm font-semibold text-foreground">
                        Comparação com a versão vigente
                    </h3>
                    <OptionTabs aria-label="Documento comparado" options={[{ value: "termos", label: "Termos de uso" }, { value: "privacidade", label: "Política de privacidade" }]} value={doc} onChange={setDoc} />
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                    <div className="flex min-w-0 flex-col gap-1.5" role="region" aria-label={vigente ? `Vigente (v${vigente.versao})` : "Vigente"}>
                        <span className="text-xs font-medium text-muted-foreground">{vigente ? `Vigente (v${vigente.versao})` : "Vigente: nenhuma versão publicada"}</span>
                        <div className="max-h-[40vh] overflow-y-auto rounded-md border bg-muted/30 p-4">{vigente ? <MarkdownText>{doc === "termos" ? vigente.termosDeUso : vigente.politicaPrivacidade}</MarkdownText> : <p className="text-sm text-muted-foreground">Sem texto vigente.</p>}</div>
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5" role="region" aria-label="Proposta">
                        <span className="text-xs font-medium text-muted-foreground">Proposta</span>
                        <div className="max-h-[40vh] overflow-y-auto rounded-md border border-primary/40 bg-card p-4">
                            <MarkdownText>{doc === "termos" ? proposta.termosDeUso : proposta.politicaPrivacidade}</MarkdownText>
                        </div>
                    </div>
                </div>
            </section>

            <section className="flex flex-col gap-2" aria-label="Pedir ajuste">
                <Label htmlFor={`${ids}-ajuste`}>Pedir ajuste ao agente</Label>
                <Textarea id={`${ids}-ajuste`} rows={2} maxLength={LEGAL_AI_REQUEST_MAX} placeholder="Ex.: deixe a seção de cookies mais curta." value={pedido} disabled={working} onChange={(event) => setPedido(event.target.value)} />
                <div className="flex justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pedido.trim().length < 3 || working}
                        onClick={() => {
                            onAdjust(pedido.trim())
                            setPedido("")
                        }}
                    >
                        Pedir ajuste
                    </Button>
                </div>
            </section>

            <div className="flex flex-col gap-2 border-t pt-4">
                <Label htmlFor={`${ids}-notas`}>Resumo das mudanças no histórico (opcional)</Label>
                <Input id={`${ids}-notas`} maxLength={LEGAL_NOTES_MAX} value={notas} disabled={working} onChange={(event) => setNotas(event.target.value)} />
                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    {publishBlock && (
                        <p id={reasonId} className="text-sm text-warning">
                            {publishBlock}
                        </p>
                    )}
                    <Button type="button" variant="outline" disabled={working} onClick={() => setConfirmDiscard(true)}>
                        Descartar
                    </Button>
                    <Button type="button" disabled={Boolean(publishBlock) || working} aria-describedby={publishBlock ? reasonId : undefined} onClick={() => setConfirmPublish(true)}>
                        {publishing ? "Publicando…" : "Publicar nova versão"}
                    </Button>
                </div>
            </div>

            <AlertDialog open={confirmPublish} onOpenChange={setConfirmPublish}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Publicar nova versão?</AlertDialogTitle>
                        <AlertDialogDescription>{`Todos os usuários, inclusive você, precisarão aceitar a versão ${(vigente?.versao ?? 0) + 1} no próximo acesso. Versões publicadas não podem ser editadas.`}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onPublish(notas.trim())}>Publicar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Descartar a proposta?</AlertDialogTitle>
                        <AlertDialogDescription>A conversa e a proposta saem daqui. Nenhuma versão é publicada.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Voltar</AlertDialogCancel>
                        <AlertDialogAction onClick={onDiscard}>Descartar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
