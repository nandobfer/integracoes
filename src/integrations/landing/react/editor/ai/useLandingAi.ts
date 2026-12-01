"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { acquireChannel, apiErrorMessage, isRealtimeAvailable, releaseChannel } from "../../../../../react/runtime"
import type { LandingBlock, LandingDocument } from "../../../document/definition"
import { applyLandingOps, type LandingOp } from "../../../document/ops"
import { findBlock, findSection } from "../../../document/rules"
import { LANDING_EDITOR_CHANNEL, LANDING_EDITOR_EVENTS, type LandingAiProposalDto, type LandingAiProposalStatus } from "../../../editor-contract"
import { landingEditorApi, landingEditorKeys } from "../api"

/**
 * Estado dos agentes no editor: disponibilidade, propostas abertas e a conversa do Designer da página. Relido quando o
 * servidor avisa (`landing-ai-changed`) e, enquanto alguma proposta minha está gerando, a cada 2 s (sem tempo real).
 */

const KEY = ["landing-editor", "ai"] as const
const WORKING: LandingAiProposalStatus[] = ["planejando", "aguardando", "gerando"]

export const isWorking = (proposal: Pick<LandingAiProposalDto, "status">) => WORKING.includes(proposal.status)

export function useLandingAi(enabled: boolean, clientId: string) {
    const client = useQueryClient()
    const [busy, setBusy] = useState(false)
    const query = useQuery({
        queryKey: KEY,
        queryFn: landingEditorApi.ai,
        enabled,
        refetchInterval: (state) => (state.state.data?.propostas.some((proposal) => proposal.clientId === clientId && isWorking(proposal)) ? 2000 : false),
    })
    // O desfecho de cada pedido entra no histórico do rascunho: o painel relê o estado junto.
    const refresh = useCallback(() => {
        void client.invalidateQueries({ queryKey: KEY })
        void client.invalidateQueries({ queryKey: landingEditorKeys.state() })
    }, [client])

    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const channel = acquireChannel(LANDING_EDITOR_CHANNEL)
        channel.bind(LANDING_EDITOR_EVENTS.ai, refresh as (data: never) => void)
        return () => {
            channel.unbind(LANDING_EDITOR_EVENTS.ai, refresh as (data: never) => void)
            releaseChannel(LANDING_EDITOR_CHANNEL)
        }
    }, [enabled, refresh])

    const run = useCallback(
        async <T>(action: () => Promise<T>, fallback: string): Promise<T | null> => {
            setBusy(true)
            try {
                const result = await action()
                refresh()
                return result
            } catch (error) {
                toast.error(apiErrorMessage(error, fallback))
                return null
            } finally {
                setBusy(false)
            }
        },
        [refresh],
    )

    const mine = useMemo(() => (query.data?.propostas ?? []).filter((proposal) => proposal.clientId === clientId), [query.data, clientId])

    // Recusa ou erro de um pedido de bloco: o motivo (e a sugestão) aparece uma vez.
    const announced = useRef(new Set<string>())
    useEffect(() => {
        for (const proposal of mine) {
            if (proposal.tipo !== "bloco" || proposal.status !== "erro" || announced.current.has(proposal.id)) continue
            announced.current.add(proposal.id)
            const item = proposal.itens[0]
            toast.warning(proposal.mensagem ?? "A IA não conseguiu alterar o elemento.", { description: item?.alternativa ? `Sugestão: ${item.alternativa}` : undefined })
        }
    }, [mine])

    return {
        data: query.data,
        isLoading: query.isLoading,
        isError: query.isError,
        refetch: query.refetch,
        busy,
        /** Proposta de bloco minha em andamento, pronta (a prévia mostra o bloco proposto) ou com erro (até fechar). */
        blockProposal: mine.find((proposal) => proposal.tipo === "bloco" && (isWorking(proposal) || proposal.status === "pronta" || proposal.status === "erro")) ?? null,
        /** Última proposta do Designer da página (aberta, aplicada ou com erro). */
        pageProposal: mine.find((proposal) => proposal.tipo === "pagina" && ["planejando", "aguardando", "gerando", "pronta", "aplicada", "erro"].includes(proposal.status)) ?? null,
        requestBlock: (blocoId: string, pedido: string, anexos: string[]) => run(() => landingEditorApi.aiBlock({ blocoId, pedido, anexos, clientId }), "Não foi possível pedir à IA."),
        requestPage: (pedido: string, anexos: string[]) => run(() => landingEditorApi.aiPage({ pedido, anexos, clientId }), "Não foi possível pedir à IA."),
        apply: (id: string, itens: string[] | null) => run(() => landingEditorApi.aiApply(id, { itens, clientId }), "Não foi possível aplicar a proposta."),
        discard: (id: string, motivo: "descartada" | "cancelada" = "descartada") => run(() => landingEditorApi.aiDiscard(id, motivo), "Não foi possível descartar a proposta."),
        undo: (id: string) => run(() => landingEditorApi.aiUndo(id, clientId), "Não foi possível desfazer a proposta."),
    }
}

/** Documento com os itens prontos da proposta aplicados (só para a prévia; nada é gravado). */
export function previewProposal(doc: LandingDocument, proposal: LandingAiProposalDto, chosen?: ReadonlySet<string>): LandingDocument {
    const ops: LandingOp[] = []
    for (const item of proposal.itens) {
        if (item.status !== "pronto" || (chosen && !chosen.has(item.blocoId))) continue
        if (item.acao === "alterar" && item.depois && findBlock(doc, item.blocoId)) ops.push({ op: "replace-block", bloco: { ...item.depois, id: item.blocoId } as unknown as Record<string, unknown> })
        else if (item.acao === "criar" && item.depois && item.destino && findSection(doc, item.destino.secaoId)) ops.push({ op: "insert-block", secao: item.destino.secaoId, indice: item.destino.indice, bloco: item.depois as unknown as Record<string, unknown> })
        else if (item.acao === "remover" && findBlock(doc, item.blocoId)) ops.push({ op: "remove-block", bloco: item.blocoId })
    }
    if (!ops.length) return doc
    try {
        return applyLandingOps(doc, ops)
    } catch {
        return doc
    }
}

export type { LandingBlock }
