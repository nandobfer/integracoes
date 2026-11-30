"use client"

import { Check, Loader2, Sparkles, X } from "lucide-react"
import { Button } from "../../../../../react/ui/button"
import { useLandingAiContext } from "./BlockAiPopover"

/**
 * Barra da proposta do Designer de bloco sobre a prévia: "IA trabalhando" enquanto gera; pronta, a prévia já mostra o
 * elemento proposto e a barra oferece "Aplicar" e "Descartar". Recusa ou erro: o motivo e a sugestão.
 */
export function ProposalBar() {
    const ai = useLandingAiContext()
    const proposal = ai?.blockProposal
    if (!ai || !proposal) return null
    const item = proposal.itens[0]
    const working = proposal.status === "gerando" || proposal.status === "planejando"
    return (
        <div className="pointer-events-auto absolute inset-x-0 top-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg" role="status" aria-live="polite">
            {working ? <Loader2 aria-hidden className="size-4 animate-spin text-primary motion-reduce:animate-none" /> : <Sparkles aria-hidden className="size-4 text-primary" />}
            <span className="min-w-0">
                {working ? (
                    <>
                        IA trabalhando em <strong>{item?.rotulo}</strong>…
                    </>
                ) : (
                    <>
                        Proposta da IA para <strong>{item?.rotulo}</strong> na prévia.
                    </>
                )}
            </span>
            {working ? (
                <Button type="button" size="sm" variant="outline" disabled={ai.busy} onClick={() => void ai.discard(proposal.id, "cancelada")}>
                    Cancelar
                </Button>
            ) : (
                <>
                    <Button type="button" size="sm" disabled={ai.busy} onClick={() => void ai.apply(proposal.id, null)}>
                        <Check aria-hidden />
                        Aplicar
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={ai.busy} onClick={() => void ai.discard(proposal.id)}>
                        <X aria-hidden />
                        Descartar
                    </Button>
                </>
            )}
        </div>
    )
}
