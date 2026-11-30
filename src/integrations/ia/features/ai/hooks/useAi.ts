"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { integrationsApi, unwrapApi, apiErrorMessage } from "../../../../../react/runtime"
import type { ApiResponse } from "../../../../../core/api-types"
import { AI_PROVIDERS, customAiProviderId, customSlugOfIntegration, type AiProviderId, type AiProviderStatusDto } from "../../../ai/providers"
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

/** Modelos do provedor. `kind: "embedding"` lista os de embedding (Gemini e OpenAI; usado pelo Engramind). */
export const useAiModels = (provider: AiProviderId | null, enabled = true, kind: "chat" | "embedding" = "chat") =>
    useQuery({
        queryKey: kind === "chat" ? key("models", provider) : key("models", provider, kind),
        queryFn: () => get<AiModelDto[]>(`/ai/providers/${provider}/models${kind === "chat" ? "" : `?kind=${kind}`}`),
        enabled: enabled && provider !== null,
        staleTime: 2 * 60_000,
        retry: false,
    })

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
export function useRefreshAiModels(provider: AiProviderId) {
    const queryClient = useQueryClient()
    return () =>
        queryClient
            .fetchQuery({ queryKey: key("models", provider), queryFn: () => get<AiModelDto[]>(`/ai/providers/${provider}/models?refresh=1`) })
            .catch((error: unknown) => toast.error(apiErrorMessage(error, "Não foi possível atualizar os modelos")))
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
