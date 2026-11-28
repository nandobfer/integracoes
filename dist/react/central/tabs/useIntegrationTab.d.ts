/** Parâmetro da URL com a aba ativa da página da integração. */
export declare const TAB_PARAM = "aba";
/** Parâmetro da URL com a seção a destacar dentro da aba (preenchido ao resolver um id antigo). */
export declare const SECTION_PARAM = "secao";
/** Id antigo de aba → aba atual (e a seção dentro dela), para links de abas fundidas ou removidas. */
export type TabAliases<T extends string> = Readonly<Record<string, {
    tab: T;
    section?: string;
}>>;
/** Aba pedida na URL, se existir (ou o destino de um id antigo em `aliases`); senão a padrão. */
export declare function parseTab<T extends string>(search: string, tabs: readonly T[], fallback: T, param?: string, aliases?: TabAliases<T>): T;
/**
 * URL canônica quando `?aba=` traz um id antigo: troca pelo id atual (a padrão é omitida) e grava a
 * seção em `?secao=`. `null` quando não há o que reescrever.
 */
export declare function canonicalAliasUrl<T extends string>(location: {
    pathname: string;
    search: string;
    hash: string;
}, aliases: TabAliases<T>, fallback: T, param?: string): string | null;
/** URL com a aba (a padrão é omitida), preservando os demais parâmetros e o hash. */
export declare function urlWithTab(location: {
    pathname: string;
    search: string;
    hash: string;
}, tab: string, fallback: string, param?: string): string;
/** Retorno de `useIntegrationTab` (e do roteador de abas do app). */
export interface IntegrationTabState<T extends string> {
    tab: T;
    requestTab: (next: T) => void;
    pendingTab: T | null;
    confirmDiscard: () => void;
    cancelDiscard: () => void;
}
/** Pedido de aba entregue ao roteador do app (`IntegrationsProvider.tabRoute`). */
export interface IntegrationTabRouteRequest<T extends string> {
    /** Caminho da página da integração (já com a base da central), onde a aba é o próximo segmento. */
    basePath: string;
    tabs: readonly T[];
    fallback: T;
    hasChanges: boolean;
    discard: () => void;
    aliases?: TabAliases<T>;
    /** Parâmetro da aba no formato padrão (`?aba=`). */
    param?: string;
}
/**
 * Roteador de abas do app: troca o padrão `?aba=` por outro formato (ex.: a aba no caminho,
 * `/integracoes/<id>/<aba>`, no Zaturno). É um hook: chamado sempre, na mesma ordem.
 */
export type IntegrationTabRouteHook = <T extends string>(request: IntegrationTabRouteRequest<T>) => IntegrationTabState<T>;
/** Uso interno: o provider entrega o roteador do app e a página da integração entrega o caminho dela. */
export declare const IntegrationTabRouteProvider: import("react").Provider<{
    hook: IntegrationTabRouteHook | null;
    basePath: string | null;
}>;
export declare function useIntegrationTabRoute(): {
    hook: IntegrationTabRouteHook | null;
    basePath: string | null;
};
/**
 * Aba ativa com a URL como fonte única (`?aba=…`, padrão omitida, `history.replaceState`). Trocar
 * de aba com alterações não salvas pede "Descartar alterações?" (`pendingTab` até confirmar).
 * Com o roteador de abas do app (`IntegrationsProvider.tabRoute`), as abas do nível padrão (`?aba=`) seguem o
 * formato dele (ex.: no caminho). Copiado do Orquestrador WhatsApp do CRM, genérico.
 */
export declare function useIntegrationTab<T extends string>(tabs: readonly T[], fallback: T, hasChanges: boolean, discard: () => void, param?: string, aliases?: TabAliases<T>): IntegrationTabState<T>;
