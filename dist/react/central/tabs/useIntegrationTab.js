"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { HOST_TAB_PARAM } from "../../../core/definition.js";
/** Parâmetro da URL com a aba ativa da página da integração. */
export const TAB_PARAM = HOST_TAB_PARAM;
const TAB_CHANGE_EVENT = "integration-tab-change";
/** Parâmetro da URL com a seção a destacar dentro da aba (preenchido ao resolver um id antigo). */
export const SECTION_PARAM = "secao";
/** Aba pedida na URL, se existir (ou o destino de um id antigo em `aliases`); senão a padrão. */
export function parseTab(search, tabs, fallback, param = TAB_PARAM, aliases) {
    const value = new URLSearchParams(search).get(param);
    if (value && tabs.includes(value))
        return value;
    const alias = value ? aliases?.[value] : undefined;
    return alias ? alias.tab : fallback;
}
/**
 * URL canônica quando `?aba=` traz um id antigo: troca pelo id atual (a padrão é omitida) e grava a
 * seção em `?secao=`. `null` quando não há o que reescrever.
 */
export function canonicalAliasUrl(location, aliases, fallback, param = TAB_PARAM) {
    const params = new URLSearchParams(location.search);
    const value = params.get(param);
    const alias = value ? aliases[value] : undefined;
    if (!alias)
        return null;
    if (alias.tab === fallback)
        params.delete(param);
    else
        params.set(param, alias.tab);
    if (alias.section)
        params.set(SECTION_PARAM, alias.section);
    const search = params.toString();
    return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
/** URL com a aba (a padrão é omitida), preservando os demais parâmetros e o hash. */
export function urlWithTab(location, tab, fallback, param = TAB_PARAM) {
    const params = new URLSearchParams(location.search);
    if (tab === fallback)
        params.delete(param);
    else
        params.set(param, tab);
    const search = params.toString();
    return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
function subscribe(onChange) {
    window.addEventListener("popstate", onChange);
    window.addEventListener(TAB_CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener("popstate", onChange);
        window.removeEventListener(TAB_CHANGE_EVENT, onChange);
    };
}
const getSnapshot = () => window.location.search;
const getServerSnapshot = () => "";
const TabRouteContext = createContext({ hook: null, basePath: null });
/** Uso interno: o provider entrega o roteador do app e a página da integração entrega o caminho dela. */
export const IntegrationTabRouteProvider = TabRouteContext.Provider;
export function useIntegrationTabRoute() {
    return useContext(TabRouteContext);
}
/**
 * Aba ativa com a URL como fonte única (`?aba=…`, padrão omitida, `history.replaceState`). Trocar
 * de aba com alterações não salvas pede "Descartar alterações?" (`pendingTab` até confirmar).
 * Com o roteador de abas do app (`IntegrationsProvider.tabRoute`), as abas do nível padrão (`?aba=`) seguem o
 * formato dele (ex.: no caminho). Copiado do Orquestrador WhatsApp do CRM, genérico.
 */
export function useIntegrationTab(tabs, fallback, hasChanges, discard, param = TAB_PARAM, aliases) {
    const route = useIntegrationTabRoute();
    // O roteador do app vale só para o nível padrão e dentro da página de uma integração (fixo por toda a vida do componente).
    const useTab = param === TAB_PARAM && route.hook && route.basePath ? route.hook : useQueryTab;
    return useTab({ basePath: route.basePath ?? "", tabs, fallback, hasChanges, discard, aliases, param });
}
function useQueryTab({ tabs, fallback, hasChanges, discard, param = TAB_PARAM, aliases }) {
    const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const tab = parseTab(search, tabs, fallback, param, aliases);
    useEffect(() => {
        if (!aliases)
            return;
        const next = canonicalAliasUrl(window.location, aliases, fallback, param);
        if (!next)
            return;
        window.history.replaceState(window.history.state, "", next);
        window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
    }, [aliases, fallback, param, search]);
    const [pendingTab, setPendingTab] = useState(null);
    const go = useCallback((next) => {
        const url = new URL(urlWithTab(window.location, next, fallback, param), window.location.origin);
        if (param !== SECTION_PARAM)
            url.searchParams.delete(SECTION_PARAM);
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
        window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
    }, [fallback, param]);
    const requestTab = useCallback((next) => {
        if (next === tab)
            return;
        if (hasChanges)
            setPendingTab(next);
        else
            go(next);
    }, [go, hasChanges, tab]);
    const confirmDiscard = useCallback(() => {
        if (!pendingTab)
            return;
        discard();
        go(pendingTab);
        setPendingTab(null);
    }, [discard, go, pendingTab]);
    return { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard: () => setPendingTab(null) };
}
