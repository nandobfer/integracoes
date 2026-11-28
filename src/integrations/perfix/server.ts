import { readFile } from "node:fs/promises"
import path from "node:path"
import { z } from "zod"
import { defineIntegrationServer, type IntegrationRoute, type IntegrationRouteContext, type IntegrationServerAdapter } from "../../server/adapter"
import { loggerFor, okResponse, parseBody, route } from "../../server/services"
import { fail, warnResult, type IntegrationTester } from "../../server/tester"
import {
    PERFIX_DEFAULT_PACKAGE,
    PERFIX_DEFAULT_REPOSITORY,
    PERFIX_INTEGRATION_ID,
    pinnedRefOf,
    shortRef,
    type PerfixCatalogDto,
    type PerfixGroupOptionDto,
    type PerfixLatestTag,
    type PerfixOverviewDto,
    type PerfixRoleDto,
    type PerfixScopeDto,
    type PerfixSignupSettingsDto,
    type PerfixSignupSettingsInput,
    type PerfixUpdateCheck,
    type PerfixVersionDto,
} from "./index"

/**
 * Servidor da integração Perfix. O app injeta o que é dele — o catálogo (`permissionCount`), os escopos, os perfis
 * (globais e de cada grupo), os grupos que quem pede alcança e o perfil padrão dos novos usuários (com as regras dele)
 * — e o módulo monta a visão geral, a versão (GitHub, cache de 1 h), o teste e as rotas `perfix/...`. Só leitura,
 * exceto o perfil padrão.
 */

export const PERFIX_UPDATE_CACHE_MS = 60 * 60 * 1000
const GITHUB_API = "https://api.github.com"
const TIMEOUT_MS = 8_000

/** Contexto da requisição entregue às injeções (o app lê a própria sessão a partir dele, se quiser). */
export type PerfixRequestContext = Pick<IntegrationRouteContext, "request" | "actor">

export interface PerfixServerOptions {
    /** Quantas permissões o catálogo do app tem. */
    permissionCount(): number | Promise<number>
    scopes(): PerfixScopeDto[] | Promise<PerfixScopeDto[]>
    /** Perfis globais, na ordem da hierarquia (topo primeiro). */
    roles(): Promise<PerfixRoleDto[]>
    /**
     * Grupos com perfis próprios (no app, as empresas) que quem pede alcança. Chamada só pela rota `perfix/visao-geral`,
     * com o contexto da requisição; o teste de conexão (que roda também no agendador, sem requisição) não a chama.
     */
    groups(context?: PerfixRequestContext): Promise<PerfixGroupOptionDto[]>
    /** Perfis de um grupo; fora do alcance ou inexistente lança o 404 genérico do app (`DomainError`). */
    groupRoles(groupId: string, context: PerfixRequestContext): Promise<PerfixRoleDto[]>
    /** Perfil padrão dos novos usuários: leitura e troca (a troca valida e audita no app; conflito de versão = 409). */
    signupSettings: {
        read(): Promise<PerfixSignupSettingsDto>
        update(input: PerfixSignupSettingsInput, context: PerfixRequestContext): Promise<{ defaultRoleId: string | null; version: number }>
    }
    /** O perfil é o administrador (acesso total)? Padrão: ativo e com acesso total. */
    isAdministrator?(role: PerfixRoleDto): boolean
    /** Repositório no GitHub (`dono/nome`, padrão `nandobfer/Perfix`). */
    repository?: string
    /** Nome do pacote instalado (padrão `@nandobfer/perfix`). */
    packageName?: string
    /** Raiz do app (onde está o `package.json`; padrão: o diretório atual). */
    root?: string
    /** Identidade (`User-Agent`) nas consultas ao GitHub. */
    userAgent?: string
    fetcher?: typeof fetch
}

let configured: PerfixServerOptions | null = null

function options(): PerfixServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/perfix: registre perfixServer({ ... }) no runtime")
    return configured
}

const log = () => loggerFor({ integrationId: PERFIX_INTEGRATION_ID })

let cached: { ref: string; at: number; check: PerfixUpdateCheck } | null = null

/** Limpa o cache da verificação (testes). */
export function resetPerfixUpdateCache(): void {
    cached = null
}

async function readJson(file: string): Promise<Record<string, unknown> | null> {
    try {
        return JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>
    } catch {
        return null
    }
}

/** Commit fixado no `package.json` do app e `version` do pacote instalado. */
export async function readInstalledPerfix(root = options().root ?? process.cwd(), packageName = options().packageName ?? PERFIX_DEFAULT_PACKAGE): Promise<Pick<PerfixVersionDto, "pinnedRef" | "packageVersion">> {
    const app = await readJson(path.join(root, "package.json"))
    const deps = (app?.dependencies ?? {}) as Record<string, string>
    const pkg = await readJson(path.join(root, "node_modules", ...packageName.split("/"), "package.json"))
    return { pinnedRef: pinnedRefOf(deps[packageName]), packageVersion: typeof pkg?.version === "string" ? pkg.version : null }
}

async function github<T>(route: string, fetcher: typeof fetch, userAgent: string): Promise<T> {
    const response = await fetcher(`${GITHUB_API}${route}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": userAgent },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
    })
    if (!response.ok) throw new Error(`GitHub respondeu HTTP ${response.status}`)
    return (await response.json()) as T
}

/** Consulta a última tag e quantos commits a `main` tem à frente do commit fixado (cache de 1 h por processo). */
export async function checkPerfixUpdate(ref: string, input: { fetcher?: typeof fetch; now?: number; repository?: string; userAgent?: string } = {}): Promise<PerfixUpdateCheck> {
    const now = input.now ?? Date.now()
    if (cached && cached.ref === ref && now - cached.at < PERFIX_UPDATE_CACHE_MS) return cached.check
    const fetcher = input.fetcher ?? configured?.fetcher ?? fetch
    const repository = input.repository ?? configured?.repository ?? PERFIX_DEFAULT_REPOSITORY
    const userAgent = input.userAgent ?? configured?.userAgent ?? "integracoes"
    let check: PerfixUpdateCheck
    try {
        const tags = await github<Array<{ name: string; commit: { sha: string } }>>(`/repos/${repository}/tags?per_page=1`, fetcher, userAgent)
        const latestTag: PerfixLatestTag | null = tags[0] ? { name: tags[0].name, commit: tags[0].commit.sha } : null
        const compare = await github<{ ahead_by: number }>(`/repos/${repository}/compare/${encodeURIComponent(ref)}...main`, fetcher, userAgent)
        const atLatestTag = Boolean(latestTag && (latestTag.commit === ref || latestTag.name === ref))
        check = { status: "ok", checkedAt: new Date(now).toISOString(), latestTag, behindMain: Math.max(0, compare.ahead_by ?? 0), atLatestTag }
    } catch (error) {
        log().warn({ err: error instanceof Error ? error.message : String(error), ref }, "[perfix] Não foi possível verificar versão nova no GitHub")
        check = { status: "error", checkedAt: new Date(now).toISOString(), message: "Não foi possível verificar versão nova" }
    }
    cached = { ref, at: now, check }
    return check
}

/** Versão em uso e a verificação de versão nova. */
export async function getPerfixVersion(): Promise<PerfixVersionDto> {
    const repository = options().repository ?? PERFIX_DEFAULT_REPOSITORY
    const installed = await readInstalledPerfix()
    const update: PerfixUpdateCheck = installed.pinnedRef
        ? await checkPerfixUpdate(installed.pinnedRef)
        : { status: "error", checkedAt: new Date().toISOString(), message: "Não foi possível identificar o commit fixado no package.json" }
    return { ...installed, repository, update }
}

/** Catálogo, escopos e perfis globais, sem os grupos: não depende de sessão nem de requisição. */
export async function getPerfixCatalog(): Promise<PerfixCatalogDto> {
    const app = options()
    const [permissoes, escopos, perfisGlobais] = await Promise.all([app.permissionCount(), app.scopes(), app.roles()])
    return { permissoes, escopos, perfisGlobais }
}

/** Visão geral: o catálogo e os grupos que quem pede alcança. */
export async function getPerfixOverview(context?: PerfixRequestContext): Promise<PerfixOverviewDto> {
    const [catalog, empresas] = await Promise.all([getPerfixCatalog(), options().groups(context)])
    return { ...catalog, empresas }
}

/** O administrador (acesso total) existe e está ativo? */
export function hasActiveAdministrator(roles: readonly PerfixRoleDto[]): boolean {
    const isAdmin = configured?.isAdministrator ?? ((role: PerfixRoleDto) => role.acessoTotal)
    return roles.some((role) => role.ativo && isAdmin(role))
}

/**
 * Teste (botão e agendador, sem requisição: não lê os grupos): catálogo carregado, perfis acessíveis, administrador ativo, perfil padrão válido (aviso quando não estiver:
 * o cadastro fica fechado) e GitHub acessível para verificar versão nova (aviso quando não estiver).
 */
export const testPerfix: IntegrationTester = async ({ emit }) => {
    const overview = await getPerfixCatalog().catch((error: unknown) => fail(`Não foi possível ler os perfis: ${error instanceof Error ? error.message : String(error)}`))
    emit("success", `Catálogo carregado: ${overview.permissoes} permissões e ${overview.escopos.length} escopos`)
    emit("success", `${overview.perfisGlobais.length} perfil(is) global(is) na hierarquia`)
    if (!hasActiveAdministrator(overview.perfisGlobais)) fail("O perfil Administrador (acesso total) não está ativo: rode o bootstrap do administrador")
    emit("success", "Administrador ativo")

    const warnings: string[] = []
    const signup = await options().signupSettings.read()
    const role = signup.roleOptions.find((item) => item.id === signup.defaultRoleId)
    if (role) emit("success", `Perfil padrão dos novos usuários: ${role.nome}`)
    else {
        emit("warn", "Sem perfil padrão válido: o cadastro de novos usuários está fechado")
        warnings.push("cadastro de novos usuários fechado")
    }

    const version = await getPerfixVersion()
    emit("info", `Versão em uso: ${version.pinnedRef ? shortRef(version.pinnedRef) : "commit não identificado"}${version.packageVersion ? ` (pacote ${version.packageVersion})` : ""}`)
    if (version.update.status === "error") {
        emit("warn", version.update.message)
        warnings.push("GitHub inacessível")
    } else emit("success", version.update.behindMain === 0 ? "Em dia com a main" : `A main tem ${version.update.behindMain} commit(s) à frente`)

    return warnings.length ? warnResult(`Perfix carregado, com aviso: ${warnings.join(" e ")}`) : "Perfix carregado e em dia"
}

const signupInputSchema = z.object({ defaultRoleId: z.string().min(1, "Perfil inválido").nullable(), version: z.number().int().min(0) }).strict()

/** Rotas da integração (a central confere `view` nas leituras e `edit` na troca do perfil padrão). */
export const PERFIX_ROUTES: readonly IntegrationRoute[] = [
    route("GET", "perfix/visao-geral", async (context) => okResponse(await getPerfixOverview(context))),
    route("GET", "perfix/versao", async () => okResponse(await getPerfixVersion())),
    route("GET", "perfix/empresas/:groupId/perfis", async (context) => okResponse(await options().groupRoles(context.params.groupId!, context))),
    route("GET", "perfix/settings", async () => okResponse(await options().signupSettings.read())),
    route("PATCH", "perfix/settings", async (context) => {
        const body = await parseBody(context.request, signupInputSchema)
        if (!body.ok) return body.response
        return okResponse(await options().signupSettings.update(body.data, context))
    }),
]

/** Registra as injeções do app e devolve o adaptador (teste + rotas). */
export function perfixServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PerfixServerOptions): IntegrationServerAdapter {
    const { permissionCount, scopes, roles, groups, groupRoles, signupSettings, isAdministrator, repository, packageName, root, userAgent, fetcher, ...rest } = extension
    configured = { permissionCount, scopes, roles, groups, groupRoles, signupSettings, isAdministrator, repository, packageName, root, userAgent, fetcher }
    return defineIntegrationServer({ id: PERFIX_INTEGRATION_ID, tester: testPerfix, ...rest, routes: [...PERFIX_ROUTES, ...(rest.routes ?? [])] })
}
