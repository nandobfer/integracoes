/** Parâmetro da URL com a aba ativa da página da integração. */
declare const TAB_PARAM = "aba";
/** Parâmetro da URL com a seção a destacar dentro da aba (preenchido ao resolver um id antigo). */
declare const SECTION_PARAM = "secao";
/** Id antigo de aba → aba atual (e a seção dentro dela), para links de abas fundidas ou removidas. */
type TabAliases<T extends string> = Readonly<Record<string, {
    tab: T;
    section?: string;
}>>;
/** Aba pedida na URL, se existir (ou o destino de um id antigo em `aliases`); senão a padrão. */
declare function parseTab<T extends string>(search: string, tabs: readonly T[], fallback: T, param?: string, aliases?: TabAliases<T>): T;
/**
 * URL canônica quando `?aba=` traz um id antigo: troca pelo id atual (a padrão é omitida) e grava a
 * seção em `?secao=`. `null` quando não há o que reescrever.
 */
declare function canonicalAliasUrl<T extends string>(location: {
    pathname: string;
    search: string;
    hash: string;
}, aliases: TabAliases<T>, fallback: T, param?: string): string | null;
/** URL com a aba (a padrão é omitida), preservando os demais parâmetros e o hash. */
declare function urlWithTab(location: {
    pathname: string;
    search: string;
    hash: string;
}, tab: string, fallback: string, param?: string): string;
/**
 * Aba ativa com a URL como fonte única (`?aba=…`, padrão omitida, `history.replaceState`). Trocar
 * de aba com alterações não salvas pede "Descartar alterações?" (`pendingTab` até confirmar).
 * Copiado do Orquestrador WhatsApp do CRM, genérico.
 */
declare function useIntegrationTab<T extends string>(tabs: readonly T[], fallback: T, hasChanges: boolean, discard: () => void, param?: string, aliases?: TabAliases<T>): {
    tab: T;
    requestTab: (next: T) => void;
    pendingTab: T | null;
    confirmDiscard: () => void;
    cancelDiscard: () => void;
};

export { SECTION_PARAM as S, type TabAliases as T, TAB_PARAM as a, useIntegrationTab as b, canonicalAliasUrl as c, parseTab as p, urlWithTab as u };
