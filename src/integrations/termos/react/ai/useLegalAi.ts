"use client"

import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { ApiResponse } from "../../../../core/api-types"
import { integrationDebugChannel } from "../../../../core/definition"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../../../react/runtime"
import { LEGAL_AI_CHANGED_EVENT, TERMOS_INTEGRATION_ID, type LegalAiSessionDto, type LegalAiStateDto } from "../../index"

/**
 * Dados do Redator de termos na tela: o estado (disponibilidade + conversa aberta de quem vê), as ações da conversa e
 * o tempo real (`legal-ai-changed`, payload `{ sessaoId }`). Sem tempo real, relê a cada 2 s enquanto o agente pensa.
 */

export const legalAiKeys = { state: ["legal", "ai"] as const }
const BASE = "/integrations/termos/ia"

export function useLegalAiState(enabled = true) {
    const realtime = isRealtimeAvailable()
    return useQuery({
        queryKey: legalAiKeys.state,
        enabled,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<LegalAiStateDto>>(BASE)).data),
        refetchInterval: (query) => (!realtime && query.state.data?.sessao?.status === "pensando" ? 2000 : false),
    })
}

/** Releitura do estado quando uma conversa muda (o payload só diz qual; quem não é dono não a vê). */
export function useLegalAiRealtime(enabled = true) {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const name = integrationDebugChannel(TERMOS_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refresh = () => void queryClient.invalidateQueries({ queryKey: legalAiKeys.state })
        channel.bind(LEGAL_AI_CHANGED_EVENT, refresh)
        return () => {
            channel.unbind(LEGAL_AI_CHANGED_EVENT, refresh)
            releaseChannel(name)
        }
    }, [enabled, queryClient])
}

type Action =
    | { kind: "comecar"; recomecar?: boolean }
    | { kind: "responder"; perguntaId: string; opcoes: string[]; texto: string }
    | { kind: "pendencias"; respostas: { pendenciaId: string; opcoes: string[]; texto: string }[] }
    | { kind: "ajuste"; pedido: string }
    | { kind: "cancelar" }
    | { kind: "tentar-de-novo" }
    | { kind: "descartar" }

const ACTION_ERROR: Record<Action["kind"], string> = {
    comecar: "Não foi possível começar a entrevista.",
    responder: "Não foi possível enviar a resposta.",
    pendencias: "Não foi possível enviar as respostas das pendências.",
    ajuste: "Não foi possível pedir o ajuste.",
    cancelar: "Não foi possível cancelar.",
    "tentar-de-novo": "Não foi possível tentar de novo.",
    descartar: "Não foi possível descartar a proposta.",
}

/** Ações da conversa (toda resposta do servidor substitui o estado; erro aparece em toast e relê o estado). */
export function useLegalAiActions(sessaoId: string | null) {
    const queryClient = useQueryClient()
    const setSession = (sessao: LegalAiSessionDto | null) => queryClient.setQueryData<LegalAiStateDto>(legalAiKeys.state, (old) => (old ? { ...old, sessao } : old))
    const action = useMutation({
        mutationFn: async (input: Action): Promise<LegalAiSessionDto | null> => {
            const api = integrationsApi()
            const path = `${BASE}/sessoes/${sessaoId ?? ""}`
            switch (input.kind) {
                case "comecar":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${BASE}/sessoes`, { recomecar: input.recomecar ?? false })).data)
                case "responder":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${path}/respostas`, { perguntaId: input.perguntaId, opcoes: input.opcoes, texto: input.texto })).data)
                case "pendencias":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${path}/pendencias`, { respostas: input.respostas })).data)
                case "ajuste":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${path}/ajuste`, { pedido: input.pedido })).data)
                case "cancelar":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${path}/cancelar`, {})).data)
                case "tentar-de-novo":
                    return unwrapApi((await api.post<ApiResponse<LegalAiSessionDto>>(`${path}/tentar-de-novo`, {})).data)
                case "descartar":
                    unwrapApi((await api.post<ApiResponse<{ descartada: true }>>(`${path}/descartar`, {})).data)
                    return null
            }
        },
        onSuccess: (sessao, input) => {
            setSession(sessao)
            if (input.kind === "descartar") toast.success("Proposta descartada: nada foi publicado")
        },
        onError: (error, input) => {
            toast.error(apiErrorMessage(error, ACTION_ERROR[input.kind]))
            void queryClient.invalidateQueries({ queryKey: legalAiKeys.state })
        },
    })
    const publish = useMutation({
        mutationFn: async (input: { revisao: number; notas: string }) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number; sessao: LegalAiSessionDto }>>(`${BASE}/sessoes/${sessaoId ?? ""}/publicar`, input)).data),
        onSuccess: ({ versao, sessao }) => {
            setSession(sessao)
            toast.success(`Versão ${versao} publicada`)
            void queryClient.invalidateQueries({ queryKey: ["legal"] })
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão"))
            void queryClient.invalidateQueries({ queryKey: legalAiKeys.state })
        },
    })
    return { action, publish }
}
