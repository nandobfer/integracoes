"use client";
import Fuse from "fuse.js";
import { urlFilterCodecs } from "../hooks/useUrlFilters.js";
/**
 * Filtros da lista de integrações (regra única, sem DOM). Tudo na URL: `busca`, `origem`, `situacao` e `config`, com os
 * valores padrão omitidos. A busca é local, tolerante a erro de digitação e sem diferenciar acentos.
 */
export const INTEGRATION_ORIGIN_FILTERS = ["todas", "library", "app"];
export const INTEGRATION_STATUS_FILTERS = ["todas", "ok", "warn", "error", "unknown", "untested"];
export const INTEGRATION_CONFIG_FILTERS = ["todas", "configurada", "nao-configurada"];
export const DEFAULT_INTEGRATION_FILTERS = { busca: "", origem: "todas", situacao: "todas", config: "todas" };
export const INTEGRATION_FILTERS_SCHEMA = {
    busca: urlFilterCodecs.string(),
    origem: urlFilterCodecs.string(INTEGRATION_ORIGIN_FILTERS),
    situacao: urlFilterCodecs.string(INTEGRATION_STATUS_FILTERS),
    config: urlFilterCodecs.string(INTEGRATION_CONFIG_FILTERS),
};
export const INTEGRATION_ORIGIN_OPTIONS = [
    { value: "todas", label: "Todas" },
    { value: "library", label: "Biblioteca" },
    { value: "app", label: "Próprio" },
];
export const INTEGRATION_STATUS_OPTIONS = [
    { value: "todas", label: "Todas" },
    { value: "ok", label: "Conectado" },
    { value: "warn", label: "Disponível com restrição" },
    { value: "error", label: "Falha na conexão" },
    { value: "unknown", label: "Ainda não verificado" },
    { value: "untested", label: "Sem teste" },
];
export const INTEGRATION_CONFIG_OPTIONS = [
    { value: "todas", label: "Todas" },
    { value: "configurada", label: "Configurada" },
    { value: "nao-configurada", label: "Não configurada" },
];
const SEARCH_KEYS = ["name", "description", "id"];
function searchItems(items, query) {
    const text = query.trim();
    if (!text)
        return [...items];
    const fuse = new Fuse([...items], { keys: SEARCH_KEYS, threshold: 0.35, ignoreLocation: true, ignoreDiacritics: true });
    const found = new Set(fuse.search(text).map((result) => result.item.id));
    // Mantém a ordem da lista (a da API), não a da relevância.
    return items.filter((item) => found.has(item.id));
}
/** Algum filtro além da busca está ativo? Os itens "Em desenvolvimento" não têm origem, situação nem configuração. */
function narrowsBeyondSearch(filters) {
    return filters.origem !== "todas" || filters.situacao !== "todas" || filters.config !== "todas";
}
function matchesSource(source, filter) {
    return filter === "todas" || source === filter;
}
function matchesStatus(status, filter) {
    return filter === "todas" || (status ?? "unknown") === filter;
}
function matchesConfig(configured, filter) {
    return filter === "todas" || (filter === "configurada" ? configured : !configured);
}
/** Há algum filtro aplicado (para o estado vazio "com esses filtros")? */
export function hasActiveIntegrationFilters(filters) {
    return filters.busca.trim() !== "" || narrowsBeyondSearch(filters);
}
/** Recorta a lista (já filtrada pelo servidor pelo que a pessoa vê) pelos filtros da tela. */
export function filterIntegrations(items, inDevelopment, filters) {
    const visible = searchItems(items, filters.busca).filter((item) => matchesSource(item.source, filters.origem) && matchesStatus(item.health?.status, filters.situacao) && matchesConfig(item.configured, filters.config));
    return { items: visible, inDevelopment: narrowsBeyondSearch(filters) ? [] : searchItems(inDevelopment, filters.busca) };
}
