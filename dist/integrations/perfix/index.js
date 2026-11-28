import { defineLibraryIntegration } from "../../core/definition.js";
/**
 * Integração "Perfix" (subpath `/perfix`) — parte PURA: a definição, as abas, os DTOs e a leitura da versão. A
 * biblioteca de permissões `@nandobfer/perfix` fica instalada no app direto do GitHub, com um commit fixo: a "versão
 * em uso" é o commit e o `version` do pacote; a "versão nova" compara o commit com a última tag e com a `main`.
 * Catálogo, escopos, perfis e o perfil padrão dos novos usuários vêm do app (`perfixServer({ ... })`).
 */
export const PERFIX_INTEGRATION_ID = "perfix";
export const PERFIX_DEFAULT_REPOSITORY = "nandobfer/Perfix";
export const PERFIX_DEFAULT_PACKAGE = "@nandobfer/perfix";
/** Abas da página da integração. */
export const PERFIX_TABS = [
    { id: "geral", label: "Geral" },
    { id: "perfis", label: "Perfis" },
    { id: "escopos", label: "Escopos" },
];
/** Texto de como trocar a versão (a tela não troca: é uma mudança do projeto). */
export const PERFIX_UPDATE_HINT = "Para trocar a versão, atualize o commit no package.json do projeto e rode pnpm install.";
/** Commit (ou tag) fixado na dependência `github:dono/repo#<ref>`; `null` sem referência. */
export function pinnedRefOf(spec) {
    const value = spec?.trim();
    if (!value)
        return null;
    const hash = value.lastIndexOf("#");
    if (hash < 0)
        return null;
    const ref = value.slice(hash + 1).trim();
    return ref || null;
}
/** Forma curta do commit (7 caracteres) para a tela; tags ficam como estão. */
export function shortRef(ref) {
    return /^[0-9a-f]{40}$/i.test(ref) ? ref.slice(0, 7) : ref;
}
/** Resumo da verificação para a tela ("Versão em dia", "Há versão nova" ou o motivo de não ter verificado). */
export function describeUpdate(check) {
    if (check.status === "error")
        return { tone: "neutral", text: "Não foi possível verificar versão nova" };
    if (check.behindMain === 0)
        return { tone: "success", text: "Em dia com a versão mais recente (main)" };
    const tag = check.latestTag && !check.atLatestTag ? ` A última tag publicada é ${check.latestTag.name}.` : "";
    return { tone: "warning", text: `Há versão nova: ${check.behindMain} commit(s) à frente na main.${tag}` };
}
export function perfixIntegration(overrides = {}) {
    return defineLibraryIntegration({
        id: PERFIX_INTEGRATION_ID,
        name: "Perfix",
        description: "Permissões: versão da biblioteca, perfis, escopos e o perfil padrão dos novos usuários",
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        ...overrides,
    });
}
