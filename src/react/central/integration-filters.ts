import Fuse from "fuse.js"
import type { IntegrationHealthStatus, IntegrationListItemDto } from "../../core/dto"
import type { IntegrationSource } from "../../core/fields"
import { urlFilterCodecs, type UrlFilterSchema } from "../hooks/useUrlFilters"

/**
 * Filtros da lista de integrações (regra única, sem DOM). Tudo na URL: `busca`, `origem`, `situacao` e `config`, com os
 * valores padrão omitidos. A busca é local, tolerante a erro de digitação e sem diferenciar acentos.
 */

export const INTEGRATION_ORIGIN_FILTERS = ["todas", "library", "app"] as const
export const INTEGRATION_STATUS_FILTERS = ["todas", "ok", "warn", "error", "unknown", "untested"] as const
export const INTEGRATION_CONFIG_FILTERS = ["todas", "configurada", "nao-configurada"] as const

export type IntegrationOriginFilter = (typeof INTEGRATION_ORIGIN_FILTERS)[number]
export type IntegrationStatusFilter = (typeof INTEGRATION_STATUS_FILTERS)[number]
export type IntegrationConfigFilter = (typeof INTEGRATION_CONFIG_FILTERS)[number]

export interface IntegrationListFilterValues {
    busca: string
    origem: IntegrationOriginFilter
    situacao: IntegrationStatusFilter
    config: IntegrationConfigFilter
}

export const DEFAULT_INTEGRATION_FILTERS: IntegrationListFilterValues = { busca: "", origem: "todas", situacao: "todas", config: "todas" }

export const INTEGRATION_FILTERS_SCHEMA: UrlFilterSchema<IntegrationListFilterValues> = {
    busca: urlFilterCodecs.string(),
    origem: urlFilterCodecs.string(INTEGRATION_ORIGIN_FILTERS),
    situacao: urlFilterCodecs.string(INTEGRATION_STATUS_FILTERS),
    config: urlFilterCodecs.string(INTEGRATION_CONFIG_FILTERS),
}

export const INTEGRATION_ORIGIN_OPTIONS: ReadonlyArray<{ value: IntegrationOriginFilter; label: string }> = [
    { value: "todas", label: "Todas" },
    { value: "library", label: "Biblioteca" },
    { value: "app", label: "Próprio" },
]

export const INTEGRATION_STATUS_OPTIONS: ReadonlyArray<{ value: IntegrationStatusFilter; label: string }> = [
    { value: "todas", label: "Todas" },
    { value: "ok", label: "Conectado" },
    { value: "warn", label: "Disponível com restrição" },
    { value: "error", label: "Falha na conexão" },
    { value: "unknown", label: "Ainda não verificado" },
    { value: "untested", label: "Sem teste" },
]

export const INTEGRATION_CONFIG_OPTIONS: ReadonlyArray<{ value: IntegrationConfigFilter; label: string }> = [
    { value: "todas", label: "Todas" },
    { value: "configurada", label: "Configurada" },
    { value: "nao-configurada", label: "Não configurada" },
]

/** Item "Em desenvolvimento" da lista (só a linha informativa). */
export interface InDevelopmentListItem {
    id: string
    name: string
    description: string
}

const SEARCH_KEYS = ["name", "description", "id"]

function searchItems<T extends InDevelopmentListItem>(items: readonly T[], query: string): T[] {
    const text = query.trim()
    if (!text) return [...items]
    const fuse = new Fuse([...items], { keys: SEARCH_KEYS, threshold: 0.35, ignoreLocation: true, ignoreDiacritics: true })
    const found = new Set(fuse.search(text).map((result) => result.item.id))
    // Mantém a ordem da lista (a da API), não a da relevância.
    return items.filter((item) => found.has(item.id))
}

/** Algum filtro além da busca está ativo? Os itens "Em desenvolvimento" não têm origem, situação nem configuração. */
function narrowsBeyondSearch(filters: IntegrationListFilterValues): boolean {
    return filters.origem !== "todas" || filters.situacao !== "todas" || filters.config !== "todas"
}

function matchesSource(source: IntegrationSource, filter: IntegrationOriginFilter): boolean {
    return filter === "todas" || source === filter
}

function matchesStatus(status: IntegrationHealthStatus | undefined, filter: IntegrationStatusFilter): boolean {
    return filter === "todas" || (status ?? "unknown") === filter
}

function matchesConfig(configured: boolean, filter: IntegrationConfigFilter): boolean {
    return filter === "todas" || (filter === "configurada" ? configured : !configured)
}

/** Há algum filtro aplicado (para o estado vazio "com esses filtros")? */
export function hasActiveIntegrationFilters(filters: IntegrationListFilterValues): boolean {
    return filters.busca.trim() !== "" || narrowsBeyondSearch(filters)
}

/** Recorta a lista (já filtrada pelo servidor pelo que a pessoa vê) pelos filtros da tela. */
export function filterIntegrations<I extends IntegrationListItemDto, D extends InDevelopmentListItem>(
    items: readonly I[],
    inDevelopment: readonly D[],
    filters: IntegrationListFilterValues,
): { items: I[]; inDevelopment: D[] } {
    const visible = searchItems(items, filters.busca).filter(
        (item) => matchesSource(item.source, filters.origem) && matchesStatus(item.health?.status, filters.situacao) && matchesConfig(item.configured, filters.config),
    )
    return { items: visible, inDevelopment: narrowsBeyondSearch(filters) ? [] : searchItems(inDevelopment, filters.busca) }
}
