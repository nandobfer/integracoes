"use client"

import { useIntegrations } from "./useIntegrations"
import { useIntegrationStatusLive } from "./useIntegrationStatusLive"

/**
 * Integrações da lista principal (`/integracoes` e o submenu da sidebar), na ordem da API, com o
 * status ao vivo. Integrações-filhas (provedores de IA) ficam fora: aparecem só dentro da página da mãe.
 */
export function useTopLevelIntegrations(parentId?: string) {
    const query = useIntegrations()
    // Com `parentId`, as filhas da integração (ex.: provedores dentro da página da mãe).
    const integrations = (query.data ?? []).filter((integration) => (parentId ? integration.parent === parentId : !integration.parent))
    useIntegrationStatusLive(integrations.map((integration) => integration.id))
    return { ...query, integrations }
}
