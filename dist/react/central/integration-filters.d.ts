import type { IntegrationListItemDto } from "../../core/dto";
import { type UrlFilterSchema } from "../hooks/useUrlFilters";
/**
 * Filtros da lista de integrações (regra única, sem DOM). Tudo na URL: `busca`, `origem`, `situacao` e `config`, com os
 * valores padrão omitidos. A busca é local, tolerante a erro de digitação e sem diferenciar acentos.
 */
export declare const INTEGRATION_ORIGIN_FILTERS: readonly ["todas", "library", "app"];
export declare const INTEGRATION_STATUS_FILTERS: readonly ["todas", "ok", "warn", "error", "unknown", "untested"];
export declare const INTEGRATION_CONFIG_FILTERS: readonly ["todas", "configurada", "nao-configurada"];
export type IntegrationOriginFilter = (typeof INTEGRATION_ORIGIN_FILTERS)[number];
export type IntegrationStatusFilter = (typeof INTEGRATION_STATUS_FILTERS)[number];
export type IntegrationConfigFilter = (typeof INTEGRATION_CONFIG_FILTERS)[number];
export interface IntegrationListFilterValues {
    busca: string;
    origem: IntegrationOriginFilter;
    situacao: IntegrationStatusFilter;
    config: IntegrationConfigFilter;
}
export declare const DEFAULT_INTEGRATION_FILTERS: IntegrationListFilterValues;
export declare const INTEGRATION_FILTERS_SCHEMA: UrlFilterSchema<IntegrationListFilterValues>;
export declare const INTEGRATION_ORIGIN_OPTIONS: ReadonlyArray<{
    value: IntegrationOriginFilter;
    label: string;
}>;
export declare const INTEGRATION_STATUS_OPTIONS: ReadonlyArray<{
    value: IntegrationStatusFilter;
    label: string;
}>;
export declare const INTEGRATION_CONFIG_OPTIONS: ReadonlyArray<{
    value: IntegrationConfigFilter;
    label: string;
}>;
/** Item "Em desenvolvimento" da lista (só a linha informativa). */
export interface InDevelopmentListItem {
    id: string;
    name: string;
    description: string;
}
/** Há algum filtro aplicado (para o estado vazio "com esses filtros")? */
export declare function hasActiveIntegrationFilters(filters: IntegrationListFilterValues): boolean;
/** Recorta a lista (já filtrada pelo servidor pelo que a pessoa vê) pelos filtros da tela. */
export declare function filterIntegrations<I extends IntegrationListItemDto, D extends InDevelopmentListItem>(items: readonly I[], inDevelopment: readonly D[], filters: IntegrationListFilterValues): {
    items: I[];
    inDevelopment: D[];
};
