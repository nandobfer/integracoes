"use client"

import { useId, useState } from "react"
import { Sparkles } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import type { LegalVersionDto } from "../../index"
import { LegalAiDialog } from "./LegalAiDialog"
import { useLegalAiState } from "./useLegalAi"

/**
 * "Construir com IA" no card dos termos: abre a conversa com o Redator de termos. Desabilitado com o motivo em texto
 * visível (ligado por `aria-describedby`) quando a conta não edita a integração ou o agente não está disponível; com
 * uma conversa aberta, continua mesmo com o agente desligado (para revisar, publicar ou descartar a proposta).
 */

export const LEGAL_AI_READ_ONLY_MESSAGE = "Sua conta não pode editar esta integração."

export function LegalAiButton({ readOnly, vigente }: { readOnly: boolean; vigente: LegalVersionDto | null }) {
    const ids = useId()
    const [open, setOpen] = useState(false)
    const query = useLegalAiState(!readOnly)
    const hasSession = Boolean(query.data?.sessao)
    const reason = readOnly ? LEGAL_AI_READ_ONLY_MESSAGE : query.isError ? "Não foi possível consultar o agente agora." : query.data && !query.data.disponivel && !hasSession ? `${query.data.motivo ?? "O agente não está disponível."} Configure em Integrações › Agentes.` : null
    const disabled = Boolean(reason) || (!readOnly && query.isLoading)
    const reasonId = `${ids}-motivo`
    return (
        <div className="flex flex-col items-end gap-1">
            <Button type="button" variant="outline" size="sm" disabled={disabled} aria-describedby={reason ? reasonId : undefined} onClick={() => setOpen(true)}>
                <Sparkles className="mr-1.5 size-4" aria-hidden />
                Construir com IA
            </Button>
            {reason && (
                <p id={reasonId} className="max-w-xs text-right text-xs text-muted-foreground">
                    {reason}
                </p>
            )}
            {!readOnly && <LegalAiDialog open={open} onOpenChange={setOpen} vigente={vigente} />}
        </div>
    )
}
