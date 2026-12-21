"use client"

import { useMemo } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { integrationsApi, unwrapApi, apiErrorMessage } from "../../../../../react/runtime"
import type { ApiResponse } from "../../../../../core/api-types"
import { AI_PROVIDERS, customAiProviderId, customSlugOfIntegration, getAiProvider, isAiDecisionProviderId, type AiModelModality, type AiProviderId, type AiProviderStatusDto } from "../../../ai/providers"
import type { IntegrationListItemDto } from "../../../../../core/dto"
import { useIntegrations } from "../../../../../react/hooks/useIntegrations"
import type { AiAgentDto, AiModelDto, AiSkillDto } from "../../../ai/providers"
import type { VercelGatewayCreditsDto } from "../../../ai/vercel-gateway-models"

/** Consultas dos provedores de IA (situação, modelos, agentes e skills do OpenCode). */

export const AI_QUERY_KEY = "ai"
const key = (...parts: unknown[]) => [AI_QUERY_KEY, ...parts] as const
const get = async <T,>(path: string) => unwrapApi((await integrationsApi().get<ApiResponse<T>>(path)).data)

/** Situação dos provedores de texto, derivada da lista de integrações (status ao vivo). Com
 * `includeAll`, inclui também o JEV (decisão estruturada) — usado pela feature "Tags de tarefas". */
export function toProviderStatuses(integrations: readonly IntegrationListItemDto[], includeAll = false): AiProviderStatusDto[] {
    const status = (item: IntegrationListItemDto | undefined) => {
        const configured = item?.configured === true
        return { configured, connected: configured && (item?.health.status === "ok" || item?.health.status === "warn") }
    }
    const fixed = AI_PROVIDERS.filter((provider) => includeAll || provider.supportsTextGeneration).map((provider) => ({
        id: provider.id,
        integrationId: provider.integrationId,
        name: provider.name,
        ...status(integrations.find((integration) => integration.id === provider.integrationId)),
    }))
    // Provedores customizados OpenAI compatible: entram em todo seletor de provedor de texto.
    const custom = integrations.flatMap((item) => {
        const slug = customSlugOfIntegration(item.id)
        return slug ? [{ id: customAiProviderId(slug), integrationId: item.id, name: item.name, ...status(item) }] : []
    })
    return [...fixed, ...custom]
}

export function useAiProviderStatuses(includeAll = false) {
    const query = useIntegrations()
    return { ...query, providers: toProviderStatuses(query.data ?? [], includeAll) }
}

/**
 * Modelos do provedor. `kind: "embedding"` lista os de embedding (Gemini e OpenAI; usado pelo Engramind) e
 * `kind: "decision"` os de decisão (Gemini, OpenAI, Vercel AI Gateway e JEV; OPE-268).
 */
export const useAiModels = (provider: AiProviderId | null, enabled = true, kind: "chat" | "embedding" | "decision" = "chat") =>
    useQuery({
        queryKey: kind === "chat" ? key("models", provider) : key("models", provider, kind),
        queryFn: () => get<AiModelDto[]>(`/ai/providers/${provider}/models${kind === "chat" ? "" : `?kind=${kind}`}`),
        enabled: enabled && provider !== null,
        staleTime: 2 * 60_000,
        retry: false,
    })

/** Falha de uma das modalidades enquanto a outra respondeu (OPE-268): a lista mostra o que veio e oferece nova tentativa. */
export interface AiModelsPartialError {
    modality: AiModelModality
    error: unknown
}

/**
 * Modelos do provedor nas modalidades pedidas (OPE-268): texto e/ou decisão, numa lista só. Os de decisão vêm com
 * `modality: "decision"`. Sem `modalities`, é o mesmo que `useAiModels(provider)`. Se uma modalidade falhar e a outra
 * responder, a lista traz os modelos da que respondeu e `partialError` aponta a que falhou (`retryFailed` tenta de
 * novo só ela); `isError` só quando todas as pedidas falharam.
 */
export function useAiModelsByModality(provider: AiProviderId | null, modalities: readonly AiModelModality[] | undefined, enabled = true) {
    const wantsDecision = Boolean(modalities?.includes("decision")) && provider !== null && isAiDecisionProviderId(provider)
    const wantsText = !modalities || (modalities.includes("text") && (provider === null || getAiProvider(provider).supportsTextGeneration))
    const text = useAiModels(provider, enabled && wantsText)
    const decision = useAiModels(provider, enabled && wantsDecision, "decision")
    const textFailed = wantsText && text.isError
    const decisionFailed = wantsDecision && decision.isError
    const failed = (wantsText || wantsDecision) && (!wantsText || textFailed) && (!wantsDecision || decisionFailed)
    const data = useMemo(() => {
        if (!modalities) return text.data
        if (!wantsText && !wantsDecision) return []
        // Espera cada modalidade pedida terminar (com dados ou com erro) para não piscar uma lista incompleta.
        if ((wantsText && !text.data && !text.isError) || (wantsDecision && !decision.data && !decision.isError)) return undefined
        const textModels = wantsText ? (text.data ?? []).filter((model) => model.modality !== "decision") : []
        const decisionModels = wantsDecision ? (decision.data ?? []).map((model) => ({ ...model, modality: "decision" as const })) : []
        return [...textModels, ...decisionModels]
    }, [modalities, text.data, text.isError, decision.data, decision.isError, wantsText, wantsDecision])
    const partialError: AiModelsPartialError | null = failed ? null : textFailed ? { modality: "text", error: text.error } : decisionFailed ? { modality: "decision", error: decision.error } : null
    return {
        data: failed ? undefined : data,
        isLoading: (wantsText && text.isLoading) || (wantsDecision && decision.isLoading),
        isFetching: (wantsText && text.isFetching) || (wantsDecision && decision.isFetching),
        isError: failed,
        error: textFailed ? text.error : decision.error,
        partialError,
        retryFailed: () => Promise.all([textFailed ? text.refetch() : null, decisionFailed ? decision.refetch() : null]),
        refetch: () => Promise.all([wantsText ? text.refetch() : null, wantsDecision ? decision.refetch() : null]),
    }
}

/** Saldo do Vercel AI Gateway somado entre as chaves cadastradas (aba Consumo, OPE-230). */
export const useVercelGatewayCredits = (enabled = true) =>
    useQuery({
        queryKey: key("vercel-gateway", "credits"),
        queryFn: () => get<VercelGatewayCreditsDto>("/ai/providers/vercel-gateway/credits"),
        enabled,
        staleTime: 60_000,
        retry: false,
    })

/** Recarrega a lista ignorando o cache do servidor. */
/** Atualiza os modelos ignorando o cache do servidor; `withDecision` também os de decisão (OPE-268). */
export function useRefreshAiModels(provider: AiProviderId, withDecision = false) {
    const queryClient = useQueryClient()
    const refetch = (kind: "chat" | "decision") =>
        queryClient.fetchQuery({ queryKey: kind === "chat" ? key("models", provider) : key("models", provider, kind), queryFn: () => get<AiModelDto[]>(`/ai/providers/${provider}/models?refresh=1${kind === "chat" ? "" : `&kind=${kind}`}`) })
    return () =>
        Promise.all([refetch("chat"), ...(withDecision ? [refetch("decision")] : [])]).catch((error: unknown) => toast.error(apiErrorMessage(error, "Não foi possível atualizar os modelos")))
}

export const useAiAgents = (enabled: boolean) => useQuery({ queryKey: key("agents"), queryFn: () => get<AiAgentDto[]>("/ai/agents"), enabled, staleTime: 2 * 60_000, retry: false })

/** Skills instaladas no servidor OpenCode (sem o conteúdo). */
export const useAiSkills = (enabled: boolean) => useQuery({ queryKey: key("skills"), queryFn: () => get<AiSkillDto[]>("/ai/skills"), enabled, staleTime: 2 * 60_000, retry: false })

/** Recarrega a lista de skills ignorando o cache do servidor. */
export function useRefreshAiSkills() {
    const queryClient = useQueryClient()
    return () =>
        queryClient
            .fetchQuery({ queryKey: key("skills"), queryFn: () => get<AiSkillDto[]>("/ai/skills?refresh=1") })
            .catch((error: unknown) => toast.error(apiErrorMessage(error, "Não foi possível atualizar as skills")))
}
