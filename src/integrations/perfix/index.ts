import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Perfix" (subpath `/perfix`) — parte PURA: a definição, as abas, os DTOs e a leitura da versão. A
 * biblioteca de permissões `@nandobfer/perfix` fica instalada no app direto do GitHub, com um commit fixo: a "versão
 * em uso" é o commit e o `version` do pacote; a "versão nova" compara o commit com a última tag e com a `main`.
 * Catálogo, escopos, perfis e o perfil padrão dos novos usuários vêm do app (`perfixServer({ ... })`).
 */

export const PERFIX_INTEGRATION_ID = "perfix"
export const PERFIX_DEFAULT_REPOSITORY = "nandobfer/Perfix"
export const PERFIX_DEFAULT_PACKAGE = "@nandobfer/perfix"

/** Abas da página da integração. */
export const PERFIX_TABS = [
    { id: "geral", label: "Geral" },
    { id: "perfis", label: "Perfis" },
    { id: "escopos", label: "Escopos" },
] as const

export type PerfixTab = (typeof PERFIX_TABS)[number]["id"]

export interface PerfixScopeDto {
    name: string
    label: string
    description: string
    /** Escopo que este exige marcado no mesmo perfil. */
    requires: string | null
}

export interface PerfixRoleDto {
    id: string
    nome: string
    slug: string
    cor: string | null
    ativo: boolean
    /** Posição na hierarquia (1 = topo). */
    posicao: number
    /** Acesso total (coringa `*`). */
    acessoTotal: boolean
    permissoes: number
    escopos: string[]
}

/** Opção do seletor de perfis por grupo (no app, por empresa). */
export interface PerfixGroupOptionDto {
    id: string
    nome: string
    slug: string
}

/** Catálogo, escopos e perfis globais: não dependem de quem pede (servem ao teste e ao agendador). */
export interface PerfixCatalogDto {
    permissoes: number
    escopos: PerfixScopeDto[]
    perfisGlobais: PerfixRoleDto[]
}

export interface PerfixOverviewDto extends PerfixCatalogDto {
    empresas: PerfixGroupOptionDto[]
}

/** Perfil padrão dos novos usuários (quem se cadastra sozinho). `null` = cadastro fechado. */
export interface PerfixSignupSettingsDto {
    defaultRoleId: string | null
    version: number
    roleOptions: Array<{ id: string; nome: string }>
    /** Motivo de o cadastro ficar fechado mesmo com perfil padrão (ex.: termos não publicados); `null` = nenhum. */
    closedReason: string | null
}

export interface PerfixSignupSettingsInput {
    defaultRoleId: string | null
    version: number
}

export interface PerfixLatestTag {
    name: string
    commit: string
}

/** Resultado da verificação de versão nova (no servidor, com cache de 1 h). */
export type PerfixUpdateCheck =
    | {
          status: "ok"
          checkedAt: string
          /** Última tag publicada no GitHub (`null` sem tags). */
          latestTag: PerfixLatestTag | null
          /** Commits da `main` que o commit fixado ainda não tem (0 = em dia com a `main`). */
          behindMain: number
          /** O commit fixado é o da última tag. */
          atLatestTag: boolean
      }
    | { status: "error"; checkedAt: string; message: string }

export interface PerfixVersionDto {
    /** Referência fixada no `package.json` do app (commit ou tag), `null` quando não foi possível ler. */
    pinnedRef: string | null
    /** `version` do `package.json` do pacote instalado. */
    packageVersion: string | null
    /** Repositório no GitHub (`dono/nome`). */
    repository: string
    update: PerfixUpdateCheck
}

/** Texto de como trocar a versão (a tela não troca: é uma mudança do projeto). */
export const PERFIX_UPDATE_HINT = "Para trocar a versão, atualize o commit no package.json do projeto e rode pnpm install."

/** Commit (ou tag) fixado na dependência `github:dono/repo#<ref>`; `null` sem referência. */
export function pinnedRefOf(spec: string | undefined | null): string | null {
    const value = spec?.trim()
    if (!value) return null
    const hash = value.lastIndexOf("#")
    if (hash < 0) return null
    const ref = value.slice(hash + 1).trim()
    return ref || null
}

/** Forma curta do commit (7 caracteres) para a tela; tags ficam como estão. */
export function shortRef(ref: string): string {
    return /^[0-9a-f]{40}$/i.test(ref) ? ref.slice(0, 7) : ref
}

/** Resumo da verificação para a tela ("Versão em dia", "Há versão nova" ou o motivo de não ter verificado). */
export function describeUpdate(check: PerfixUpdateCheck): { tone: "success" | "warning" | "neutral"; text: string } {
    if (check.status === "error") return { tone: "neutral", text: "Não foi possível verificar versão nova" }
    if (check.behindMain === 0) return { tone: "success", text: "Em dia com a versão mais recente (main)" }
    const tag = check.latestTag && !check.atLatestTag ? ` A última tag publicada é ${check.latestTag.name}.` : ""
    return { tone: "warning", text: `Há versão nova: ${check.behindMain} commit(s) à frente na main.${tag}` }
}

export function perfixIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: PERFIX_INTEGRATION_ID,
        name: "Perfix",
        description: "Permissões: versão da biblioteca, perfis, escopos e o perfil padrão dos novos usuários",
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        ...overrides,
    })
}
