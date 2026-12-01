"use client"

import { useId, useState } from "react"
import { AlertTriangle, Check, CircleDashed, Loader2, RotateCcw, Sparkles, X } from "lucide-react"
import { Button } from "../../../../../react/ui/button"
import { Label } from "../../../../../react/ui/label"
import { Skeleton } from "../../../../../react/ui/skeleton"
import { Textarea } from "../../../../../react/ui/textarea"
import { LANDING_AI_REQUEST_MAX, type LandingAiItemStatus, type LandingAiProposalDto } from "../../../editor-contract"
import { Attachments, type LandingAttachment } from "./Attachments"
import { useLandingAiContext } from "./BlockAiPopover"
import { isWorking } from "./useLandingAi"

/**
 * Aba "IA" do painel: conversa com o Designer da página. O pedido vira um plano; se algum elemento estiver com outra
 * pessoa, mostra "Aguardando liberação" com "Cancelar"; depois, o andamento por elemento e a revisão: "Aceitar tudo",
 * aceite por elemento (os já gerados pela IA só com aceite individual), "Pedir ajuste" e "Desfazer proposta".
 */

const ITEM_STATUS: Record<LandingAiItemStatus, string> = {
    pendente: "Na fila",
    gerando: "Gerando…",
    pronto: "Pronto",
    erro: "Erro",
    recusado: "Recusado",
    aplicado: "Aplicado",
    pulado: "Pulado",
    desfeito: "Desfeito",
}

const ACTION: Record<string, string> = { alterar: "Alterar", criar: "Novo", remover: "Remover" }

function StatusIcon({ status }: { status: LandingAiItemStatus }) {
    if (status === "gerando") return <Loader2 aria-hidden className="size-3.5 animate-spin text-primary motion-reduce:animate-none" />
    if (status === "pronto" || status === "aplicado") return <Check aria-hidden className="size-3.5 text-primary" />
    if (status === "erro" || status === "recusado") return <AlertTriangle aria-hidden className="size-3.5 text-destructive" />
    return <CircleDashed aria-hidden className="size-3.5 text-muted-foreground" />
}

function Review({ proposal, chosen, onChosen, onAdjust }: { proposal: LandingAiProposalDto; chosen: Set<string>; onChosen(next: Set<string>): void; onAdjust(): void }) {
    const ai = useLandingAiContext()!
    const ready = proposal.itens.filter((item) => item.status === "pronto")
    const working = isWorking(proposal)
    const toggle = (blocoId: string) => {
        const next = new Set(chosen)
        if (next.has(blocoId)) next.delete(blocoId)
        else next.add(blocoId)
        onChosen(next)
    }
    return (
        <section className="flex flex-col gap-2 rounded-md border p-3" aria-label="Proposta do Designer da página">
            {proposal.status === "planejando" && (
                <p className="flex items-center gap-2 text-sm">
                    <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> Planejando as mudanças…
                </p>
            )}
            {proposal.status === "aguardando" && proposal.aguardando.length > 0 && (
                <div className="flex flex-col gap-1 rounded-md bg-warning/15 p-2 text-sm" role="status">
                    {proposal.aguardando.map((busy) => (
                        <p key={busy.blocoId}>
                            Aguardando liberação: <strong>{busy.nome ?? "Outra pessoa"}</strong> está editando {busy.rotulo}.
                        </p>
                    ))}
                </div>
            )}
            {proposal.itens.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                    {proposal.itens.map((item) => (
                        <li key={item.blocoId} className="flex items-start gap-2 text-sm">
                            {proposal.status === "pronta" && item.status === "pronto" ? (
                                <input type="checkbox" className="mt-1 accent-primary" aria-label={`Aplicar ${item.rotulo}`} checked={chosen.has(item.blocoId)} onChange={() => toggle(item.blocoId)} />
                            ) : (
                                <span className="mt-1">
                                    <StatusIcon status={item.status} />
                                </span>
                            )}
                            <span className="min-w-0 flex-1">
                                <span className="font-medium">{ACTION[item.acao]}: </span>
                                {item.rotulo}
                                <span className="block text-xs text-muted-foreground">
                                    {ITEM_STATUS[item.status]}
                                    {item.exigeAceite ? " · gerado antes pela IA: só entra se você marcar" : ""}
                                </span>
                                {(item.recusa || item.erro) && <span className="block text-xs text-destructive">{item.recusa ?? item.erro}</span>}
                                {item.alternativa && <span className="block text-xs text-muted-foreground">Sugestão: {item.alternativa}</span>}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {proposal.movimento && (proposal.movimento.pagina || proposal.movimento.secoes.length > 0) && (
                <p className="text-sm" data-testid="landing-ai-motion">
                    <span className="font-medium">Movimento: </span>
                    {[proposal.movimento.pagina ? "animações da página" : null, ...proposal.movimento.secoes.map((entry) => `seção ${entry.rotulo}`)].filter(Boolean).join(", ")}
                    <span className="block text-xs text-muted-foreground">Entra junto ao aplicar a proposta.</span>
                </p>
            )}
            {proposal.avisos.length > 0 && (
                <ul className="flex flex-col gap-1 text-xs text-warning">
                    {proposal.avisos.map((aviso) => (
                        <li key={aviso}>{aviso}</li>
                    ))}
                </ul>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
                {working && (
                    <Button type="button" size="sm" variant="outline" disabled={ai.busy} onClick={() => void ai.discard(proposal.id, "cancelada")}>
                        <X aria-hidden /> Cancelar
                    </Button>
                )}
                {proposal.status === "pronta" && ready.length === 0 && proposal.movimento && (
                    <Button type="button" size="sm" disabled={ai.busy} onClick={() => void ai.apply(proposal.id, null)}>
                        <Check aria-hidden /> Aplicar movimento
                    </Button>
                )}
                {proposal.status === "pronta" && ready.length > 0 && (
                    <>
                        <Button type="button" size="sm" disabled={ai.busy} onClick={() => void ai.apply(proposal.id, null)}>
                            <Check aria-hidden /> Aceitar tudo
                        </Button>
                        <Button type="button" size="sm" variant="outline" disabled={ai.busy || chosen.size === 0} onClick={() => void ai.apply(proposal.id, [...chosen])}>
                            Aplicar marcados ({chosen.size})
                        </Button>
                    </>
                )}
                {proposal.status === "pronta" && (
                    <>
                        <Button type="button" size="sm" variant="outline" disabled={ai.busy} onClick={onAdjust}>
                            Pedir ajuste
                        </Button>
                        <Button type="button" size="sm" variant="ghost" disabled={ai.busy} onClick={() => void ai.discard(proposal.id)}>
                            Descartar
                        </Button>
                    </>
                )}
                {proposal.status === "aplicada" && (
                    <Button type="button" size="sm" variant="outline" disabled={ai.busy} onClick={() => void ai.undo(proposal.id)}>
                        <RotateCcw aria-hidden /> Desfazer proposta
                    </Button>
                )}
            </div>
        </section>
    )
}

export function PageDesignerPanel({ chosen, onChosen }: { chosen: Set<string>; onChosen(next: Set<string>): void }) {
    const ai = useLandingAiContext()
    const id = useId()
    const [pedido, setPedido] = useState("")
    const [anexos, setAnexos] = useState<LandingAttachment[]>([])
    if (!ai || ai.isLoading) return <Skeleton className="h-48 w-full" />
    if (ai.isError || !ai.data)
        return (
            <div className="flex flex-col items-start gap-2 text-sm">
                <p>Não foi possível carregar os agentes.</p>
                <Button type="button" size="sm" variant="outline" onClick={() => void ai.refetch()}>
                    Tentar novamente
                </Button>
            </div>
        )
    const proposal = ai.pageProposal
    const blocked = !ai.data.pagina.disponivel ? ai.data.pagina.motivo : !ai.data.bloco.disponivel ? ai.data.bloco.motivo : proposal && isWorking(proposal) ? "Aguarde o pedido atual terminar (ou cancele)." : null
    const submit = async () => {
        if (pedido.trim().length < 3) return
        if (proposal?.status === "pronta") await ai.discard(proposal.id)
        const result = await ai.requestPage(pedido.trim(), anexos.map((file) => file.id))
        if (result) {
            setPedido("")
            setAnexos([])
        }
    }
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">Converse sobre a página inteira. O Designer da página planeja e cada elemento é desenhado pelo Designer de bloco; nada entra no rascunho sem você aceitar.</p>
            {ai.data.conversa.length > 0 && (
                <ol className="flex flex-col gap-2" aria-label="Conversa com o Designer da página">
                    {ai.data.conversa.slice(-12).map((message, index) => (
                        <li key={`${message.em}-${index}`} className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${message.papel === "pessoa" ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`}>
                            {message.texto}
                        </li>
                    ))}
                </ol>
            )}
            {proposal && (
                <Review
                    proposal={proposal}
                    chosen={chosen}
                    onChosen={onChosen}
                    onAdjust={() => {
                        setPedido(`Ajuste na proposta: `)
                        document.getElementById(id)?.focus()
                    }}
                />
            )}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor={id} className="flex items-center gap-1.5">
                    <Sparkles aria-hidden className="size-4 text-primary" /> Descreva o que deve mudar
                </Label>
                <Textarea id={id} rows={4} value={pedido} maxLength={LANDING_AI_REQUEST_MAX} disabled={Boolean(blocked)} aria-describedby={`${id}-info`} onChange={(event) => setPedido(event.target.value)} />
                <p id={`${id}-info`} className={`text-xs ${blocked ? "text-destructive" : "text-muted-foreground"}`}>
                    {blocked ?? "Ex.: deixe a página mais acolhedora para gestores de RH."}
                </p>
            </div>
            <Attachments value={anexos} onChange={setAnexos} disabled={Boolean(blocked)} />
            <Button type="button" disabled={Boolean(blocked) || ai.busy || pedido.trim().length < 3} onClick={() => void submit()}>
                {ai.busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Sparkles aria-hidden />}
                Enviar
            </Button>
        </div>
    )
}
