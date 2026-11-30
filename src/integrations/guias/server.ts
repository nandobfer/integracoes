import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { hasRuntime, runtime } from "../../server/runtime"
import { DomainError, failResponse, okResponse, parseBody, recordAudit, route } from "../../server/services"
import type { IntegrationTester } from "../../server/tester"
import { moduleLogger, type ModuleFallbackLogger } from "../shared/module-log"
import {
    GUIAS_INTEGRATION_ID,
    GUIDE_AUDIT_ENTITY,
    GUIDE_MESSAGES,
    GUIDES_UPDATED_EVENT,
    guideActivateVersionSchema,
    guideListQuerySchema,
    guideStatusSchema,
    sameGuideContentBy,
    type GuideContent,
    type GuideCurrentDto,
    type GuideDetailDto,
    type GuideMissingTargetDto,
    type GuideRouteOptionDto,
    type GuideRuntimeDto,
    type GuideSchemas,
    type GuideScope,
    type GuideSituation,
    type GuideSummaryDto,
    type GuideTargetOptionDto,
    type GuideVersionDto,
    type GuideVersionSummaryDto,
} from "./index"

/**
 * Servidor dos Guias: administração (lista, detalhe, criar, rascunho, publicar, tornar ativa, ativar/arquivar), com a
 * `rev` lida em toda mutação (corrida = 409 `VERSION_CONFLICT`), auditoria e aviso em tempo real só depois de gravar;
 * e a exibição na tela da pessoa (guia da tela, "já viu", elementos não encontrados). O app injeta o armazenamento, o
 * catálogo de telas e elementos, os guias de fábrica e o que fazer quando um guia é aberto de fato.
 */

// ---- Armazenamento (do app) ----

export interface StoredGuideMissingTarget {
    alvo: string
    versao: number
    ultimaVez: Date | string
    vezes: number
}

export interface StoredGuide {
    id: string
    rota: string
    ativo: boolean
    arquivado: boolean
    versaoAtiva: number | null
    ultimaVersao: number
    rev: number
    rascunho: unknown
    rascunhoPor: string | null
    rascunhoEm: Date | string | null
    alvosAusentes: StoredGuideMissingTarget[]
}

export interface StoredGuideVersion {
    guideId: string
    versao: number
    conteudo: unknown
    notas?: string | null
    reexibir?: boolean | null
    publicadoPor: string
    publicadoEm: Date | string
}

/** Campos do guia que as mutações trocam (sempre com a `rev` incrementada pelo armazenamento). */
export type GuideUpdate = Partial<Pick<StoredGuide, "ativo" | "arquivado" | "versaoAtiva" | "ultimaVersao" | "rascunho" | "rascunhoPor" | "rascunhoEm" | "alvosAusentes">>

export interface GuidesStore {
    /** Guias pela situação, por rota (até 500). */
    list(situacao: GuideSituation): Promise<StoredGuide[]>
    /** Guia pelo id (`null` também para id inválido). */
    find(id: string): Promise<StoredGuide | null>
    /** Guia ativo (não arquivado) da rota. */
    findActiveByRoute(rota: string): Promise<StoredGuide | null>
    /** Rotas com guia não arquivado. */
    routesInUse(): Promise<{ rota: string; id: string }[]>
    /** Cria o guia; `null` quando a rota já tem guia (índice único). */
    create(record: { rota: string; rascunho: GuideContent; rascunhoPor: string; criadoPor: string }): Promise<StoredGuide | null>
    /**
     * Troca os campos se a `rev` gravada ainda é `rev`, incrementando-a. `null` = outra mutação ganhou (409).
     * `"duplicate"` = a rota ficou ocupada (desarquivar).
     */
    update(id: string, rev: number, set: GuideUpdate): Promise<StoredGuide | null | "duplicate">
    /** Versões do guia, da mais nova para a mais antiga (até `limit`). */
    versions(guideId: string, limit: number): Promise<StoredGuideVersion[]>
    /** Versões pelos pares guia+versão (as vigentes da lista). */
    versionsByPairs(pairs: { guideId: string; versao: number }[]): Promise<StoredGuideVersion[]>
    findVersion(guideId: string, versao: number): Promise<StoredGuideVersion | null>
    /** Cria a versão; `false` quando ela já existe. */
    createVersion(record: StoredGuideVersion): Promise<boolean>
    /** "Já viu": a maior versão vista pela pessoa. */
    findView(userId: string, guideId: string): Promise<{ versaoVista: number } | null>
    markViewed(userId: string, guideId: string, versao: number, at: Date): Promise<void>
    /** Soma uma ocorrência do elemento não encontrado (entrada nova se não existir; guarda as `max` últimas). */
    recordMissingTarget(guideId: string, alvo: string, versao: number, at: Date, max: number): Promise<void>
    /** Nomes de quem publicou, pelo id. */
    publisherNames?(ids: string[]): Promise<Map<string, string>>
}

// ---- Catálogo (do app) ----

export interface GuideServerCatalog {
    routes(): readonly { padrao: string; titulo: string; escopo: GuideScope }[]
    isRoutePattern(rota: string): boolean
    /** Título da tela (padrão: a própria rota). */
    routeTitle(rota: string): string
    routeScope(rota: string): GuideScope
    /** Padrão da tela pelo caminho real (`null` fora do catálogo). */
    matchRoute(caminho: string): string | null
    /** Rotas em que o guia vale, da mais específica (aba) para a reserva (tela). */
    routeChain(padrao: string): readonly string[]
    /** Elementos de uma tela. */
    targetsForRoute(rota: string): readonly GuideTargetOptionDto[]
    /** Caminho legível do elemento (`undefined` fora do catálogo). */
    targetPath(id: string): string | undefined
    /** O elemento está na tela da rota. */
    targetAppliesTo(id: string, rota: string): boolean
}

export interface GuiasServerOptions<O = unknown> {
    store: GuidesStore
    catalog: GuideServerCatalog
    schemas: GuideSchemas
    /** Guias de fábrica (idempotente). Devolve o aviso da última falha, mostrado na lista e no teste. Nunca lança. */
    ensureFactory?(): Promise<string | null>
    /** Guia aberto de fato na tela (ex.: abrir a conversa do guia no assistente). */
    onOpened?(context: { guide: GuideRuntimeDto; userId: string; companyId: string | null }): Promise<O>
    auditEntity?: string
    logger?: ModuleFallbackLogger
}

let configured: GuiasServerOptions | null = null

/** Registra as opções do módulo (o adaptador `guiasServer` também registra). A exibição na tela não precisa da central. */
export function configureGuiasServer<O>(options: GuiasServerOptions<O>): void {
    configured = options as GuiasServerOptions
}

function options(): GuiasServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/guias: registre configureGuiasServer({ ... }) ou guiasServer({ ... })")
    return configured
}

export const guideLog = () => moduleLogger({ module: "guides" }, configured?.logger)

const conflict = () => new DomainError(409, GUIDE_MESSAGES.conflict, "VERSION_CONFLICT")
const notFound = () => new DomainError(404, GUIDE_MESSAGES.notFound, "NOT_FOUND")
const iso = (value: Date | string) => new Date(value).toISOString()
const MISSING_TARGETS_MAX = 50

// ---- Conteúdo e DTOs ----

/** Conteúdo gravado passa pelo schema; inválido (schema mudou, elemento saiu do catálogo) vira `null`, com aviso no log. */
export function normalizeGuideContent(raw: unknown, context: Record<string, unknown>): GuideContent | null {
    if (raw == null) return null
    const parsed = options().schemas.guideContentSchema.safeParse(raw)
    if (parsed.success) return parsed.data
    guideLog().warn({ ...context, issues: parsed.error.issues.length }, "[guides] Conteúdo do guia inválido")
    return null
}

const sameContent = (a: unknown, b: unknown) => sameGuideContentBy(options().schemas.guideContentSchema, a, b)

async function publisherNames(ids: readonly string[]): Promise<Map<string, string>> {
    const names = new Map<string, string>([["sistema", "Sistema"]])
    const found = (await options().store.publisherNames?.([...new Set(ids)])) ?? new Map()
    for (const [id, nome] of found) names.set(id, nome)
    return names
}

function versionSummary(record: StoredGuideVersion, names: Map<string, string>): GuideVersionSummaryDto {
    return { versao: record.versao, publicadoEm: iso(record.publicadoEm), publicadoPor: record.publicadoPor, publicadoPorNome: names.get(record.publicadoPor) ?? null, notas: record.notas ?? "", reexibir: Boolean(record.reexibir) }
}

function versionFull(record: StoredGuideVersion, names: Map<string, string>): GuideVersionDto | null {
    const conteudo = normalizeGuideContent(record.conteudo, { guideId: record.guideId, versao: record.versao })
    return conteudo ? { ...versionSummary(record, names), conteudo } : null
}

function guideSummary(guide: StoredGuide, active: StoredGuideVersion | null, names: Map<string, string>): GuideSummaryDto {
    const catalog = options().catalog
    const draft = normalizeGuideContent(guide.rascunho, { guideId: guide.id })
    const activeContent = active ? normalizeGuideContent(active.conteudo, { guideId: guide.id, versao: active.versao }) : null
    return {
        id: guide.id,
        rota: guide.rota,
        rotaTitulo: catalog.routeTitle(guide.rota),
        titulo: activeContent?.titulo ?? draft?.titulo ?? catalog.routeTitle(guide.rota),
        ativo: guide.ativo,
        arquivado: guide.arquivado,
        versaoAtiva: guide.versaoAtiva,
        publicadoEm: active ? iso(active.publicadoEm) : null,
        publicadoPorNome: active ? (names.get(active.publicadoPor) ?? null) : null,
        temRascunho: guide.rascunho != null,
        alvosAusentes: (guide.alvosAusentes ?? []).filter((item) => item.versao === guide.versaoAtiva).length,
        rev: guide.rev,
    }
}

function missingTargets(guide: StoredGuide, vigente: GuideVersionDto | null): GuideMissingTargetDto[] {
    const catalog = options().catalog
    return (guide.alvosAusentes ?? [])
        .filter((item) => item.versao === guide.versaoAtiva)
        .map((item) => ({
            alvo: item.alvo,
            caminho: catalog.targetPath(item.alvo) ?? item.alvo,
            versao: item.versao,
            ultimaVez: iso(item.ultimaVez),
            vezes: item.vezes,
            passos: (vigente?.conteudo.passos ?? []).filter((step) => step.alvos.includes(item.alvo)).map((step) => step.titulo),
        }))
}

function guideDetail(guide: StoredGuide, versions: StoredGuideVersion[], names: Map<string, string>): GuideDetailDto {
    const catalog = options().catalog
    const activeRecord = versions.find((version) => version.versao === guide.versaoAtiva) ?? null
    const vigente = activeRecord ? versionFull(activeRecord, names) : null
    return {
        id: guide.id,
        rota: guide.rota,
        rotaTitulo: catalog.routeTitle(guide.rota),
        escopo: catalog.routeScope(guide.rota),
        ativo: guide.ativo,
        arquivado: guide.arquivado,
        versaoAtiva: guide.versaoAtiva,
        rev: guide.rev,
        rascunho: normalizeGuideContent(guide.rascunho, { guideId: guide.id }),
        rascunhoEm: guide.rascunhoEm ? iso(guide.rascunhoEm) : null,
        vigente,
        historico: versions.map((version) => versionSummary(version, names)),
        alvosAusentes: missingTargets(guide, vigente),
    }
}

/** Resumo do conteúdo para a auditoria (nunca o JSON inteiro). */
export function guideContentDigest(content: GuideContent | null): Record<string, unknown> {
    if (!content) return { titulo: null, passos: 0 }
    return {
        titulo: content.titulo,
        passos: content.passos.length,
        alvos: [...new Set(content.passos.flatMap((step) => step.alvos))],
        acoes: content.passos.flatMap((step) => step.acoes.map((action) => action.destino + action.complemento)),
    }
}

// ---- Administração ----

async function loadGuide(id: string): Promise<StoredGuide> {
    const guide = await options().store.find(id)
    if (!guide) throw notFound()
    return guide
}

async function audit(actorId: string, guideId: string, acao: string, antes: Record<string, unknown>, depois: Record<string, unknown>) {
    await recordAudit({ userId: actorId, entidade: options().auditEntity ?? GUIDE_AUDIT_ENTITY, entidadeId: guideId, acao, antes, depois })
}

async function notify(guideId: string) {
    try {
        if (hasRuntime()) await runtime().realtime?.trigger(integrationDebugChannel(GUIAS_INTEGRATION_ID), GUIDES_UPDATED_EVENT, { guideId })
    } catch (error) {
        guideLog().warn({ err: error, guideId }, "[guides] Falha ao avisar a mudança em tempo real")
    }
}

/** Elementos e destinos do conteúdo valem para a rota do guia (o schema já garante que existem no catálogo). */
export function assertContentFitsRoute(rota: string, content: GuideContent): void {
    const catalog = options().catalog
    const wrong = content.passos.flatMap((step) => step.alvos.filter((id) => !catalog.targetAppliesTo(id, rota)))
    if (wrong.length) {
        const names = [...new Set(wrong)].map((id) => catalog.targetPath(id) ?? id)
        throw new DomainError(400, `Estes elementos não estão nesta tela: ${names.join("; ")}`, "GUIDE_TARGET_OUTSIDE_ROUTE")
    }
}

async function activeVersionContent(guide: StoredGuide): Promise<GuideContent | null> {
    if (guide.versaoAtiva == null) return null
    const record = await options().store.findVersion(guide.id, guide.versaoAtiva)
    return record ? normalizeGuideContent(record.conteudo, { guideId: guide.id, versao: record.versao }) : null
}

function assertEditable(guide: StoredGuide, rev: number) {
    if (guide.arquivado) throw new DomainError(409, GUIDE_MESSAGES.archived, "GUIDE_ARCHIVED")
    if (guide.rev !== rev) throw conflict()
}

async function updateOrConflict(id: string, rev: number, set: GuideUpdate): Promise<StoredGuide> {
    const updated = await options().store.update(id, rev, set)
    if (updated === "duplicate") throw new DomainError(409, GUIDE_MESSAGES.routeTaken, "GUIDE_ROUTE_TAKEN")
    if (!updated) throw conflict()
    return updated
}

export async function listGuides(situacao: GuideSituation = "todos"): Promise<GuideSummaryDto[]> {
    const store = options().store
    const guides = await store.list(situacao)
    const pairs = guides.filter((guide) => guide.versaoAtiva != null).map((guide) => ({ guideId: guide.id, versao: guide.versaoAtiva! }))
    const actives = pairs.length ? await store.versionsByPairs(pairs) : []
    const byGuide = new Map(actives.map((version) => [version.guideId, version]))
    const names = await publisherNames(actives.map((version) => version.publicadoPor))
    return guides.map((guide) => guideSummary(guide, byGuide.get(guide.id) ?? null, names))
}

export async function getGuideDetail(id: string): Promise<GuideDetailDto> {
    const guide = await loadGuide(id)
    const versions = await options().store.versions(guide.id, 200)
    const names = await publisherNames(versions.map((version) => version.publicadoPor))
    return guideDetail(guide, versions, names)
}

export async function getGuideVersion(id: string, versao: number): Promise<GuideVersionDto | null> {
    const guide = await loadGuide(id)
    const record = await options().store.findVersion(guide.id, versao)
    if (!record) return null
    return versionFull(record, await publisherNames([record.publicadoPor]))
}

export async function listGuideRoutes(): Promise<GuideRouteOptionDto[]> {
    const app = options()
    const byRoute = new Map((await app.store.routesInUse()).map((item) => [item.rota, item.id]))
    return app.catalog.routes().map((route) => ({ padrao: route.padrao, titulo: route.titulo, escopo: route.escopo, guiaId: byRoute.get(route.padrao) ?? null }))
}

export function listGuideTargets(rota: string): GuideTargetOptionDto[] {
    const catalog = options().catalog
    if (!catalog.isRoutePattern(rota)) throw new DomainError(400, GUIDE_MESSAGES.invalidRoute, "VALIDATION_ERROR")
    return catalog.targetsForRoute(rota).map((target) => ({ id: target.id, caminho: target.caminho, rota: target.rota, abridor: target.abridor ?? null }))
}

export function initialGuideContent(titulo: string, stepId: string = crypto.randomUUID()): GuideContent {
    return { titulo, passos: [{ id: stepId, titulo: "Boas-vindas", texto: "Oi! Vou te mostrar rapidinho o que tem nesta tela.", alvos: [], pularSemAlvo: false, acoes: [] }] }
}

/** Cria o guia da rota (inativo, com rascunho inicial). Rota que já tem guia (não arquivado) → 409. */
export async function createGuide(input: { rota: string; titulo: string }, actorId: string): Promise<{ id: string; rev: number }> {
    const app = options()
    if (!app.catalog.isRoutePattern(input.rota)) throw new DomainError(400, GUIDE_MESSAGES.invalidRoute, "VALIDATION_ERROR")
    const created = await app.store.create({ rota: input.rota, rascunho: initialGuideContent(input.titulo), rascunhoPor: actorId, criadoPor: actorId })
    if (!created) throw new DomainError(409, GUIDE_MESSAGES.routeTaken, "GUIDE_ROUTE_TAKEN")
    await audit(actorId, created.id, "CRIAR", {}, { rota: input.rota, titulo: input.titulo })
    guideLog().info({ by: actorId, guideId: created.id, rota: input.rota }, "[guides] Guia criado")
    await notify(created.id)
    return { id: created.id, rev: created.rev }
}

/** Salva o rascunho (nunca mexe na vigente). Igual à vigente → rascunho volta a `null`. */
export async function saveGuideDraft(id: string, input: { rev: number; conteudo: GuideContent }, actorId: string): Promise<{ rev: number }> {
    const guide = await loadGuide(id)
    assertEditable(guide, input.rev)
    assertContentFitsRoute(guide.rota, input.conteudo)
    const vigente = await activeVersionContent(guide)
    const draft = vigente && sameContent(vigente, input.conteudo) ? null : input.conteudo
    const updated = await updateOrConflict(guide.id, input.rev, { rascunho: draft, rascunhoPor: draft ? actorId : null, rascunhoEm: draft ? new Date() : null })
    await audit(actorId, id, "ATUALIZAR", guideContentDigest(normalizeGuideContent(guide.rascunho, {}) ?? vigente), { rascunho: guideContentDigest(draft ?? vigente) })
    await notify(id)
    return { rev: updated.rev }
}

/** Desfazer: o rascunho volta para a vigente (o histórico não muda). */
export async function discardGuideDraft(id: string, rev: number, actorId: string): Promise<{ rev: number }> {
    const guide = await loadGuide(id)
    assertEditable(guide, rev)
    if (guide.versaoAtiva == null) throw new DomainError(400, "Sem versão publicada para voltar. Edite o rascunho.", "GUIDE_NOT_PUBLISHED")
    const updated = await updateOrConflict(guide.id, rev, { rascunho: null, rascunhoPor: null, rascunhoEm: null })
    await audit(actorId, id, "ATUALIZAR", { rascunho: guideContentDigest(normalizeGuideContent(guide.rascunho, {})) }, { rascunho: "descartado", versaoAtiva: guide.versaoAtiva })
    await notify(id)
    return { rev: updated.rev }
}

/**
 * Publica o rascunho (ou o conteúdo enviado) como versão nova, que passa a ser a ativa. A primeira publicação ativa o
 * guia. 400 sem mudança; 409 em corrida (rev ou versão já existente). Nunca altera uma versão já publicada.
 */
export async function publishGuide(id: string, input: { rev: number; notas: string; reexibir: boolean; conteudo?: GuideContent }, actorId: string): Promise<{ versao: number; rev: number }> {
    const store = options().store
    const guide = await loadGuide(id)
    assertEditable(guide, input.rev)
    const vigente = await activeVersionContent(guide)
    const content = input.conteudo ?? normalizeGuideContent(guide.rascunho, { guideId: id })
    if (!content || (vigente && sameContent(vigente, content))) throw new DomainError(400, GUIDE_MESSAGES.unchanged, "GUIDE_UNCHANGED")
    assertContentFitsRoute(guide.rota, content)
    const versao = guide.ultimaVersao + 1
    const firstPublish = guide.versaoAtiva == null
    const claimed = await updateOrConflict(guide.id, input.rev, {
        ultimaVersao: versao,
        versaoAtiva: versao,
        rascunho: null,
        rascunhoPor: null,
        rascunhoEm: null,
        alvosAusentes: [],
        ...(firstPublish ? { ativo: true } : {}),
    })
    let created = false
    let failure: unknown = null
    try {
        created = await store.createVersion({ guideId: guide.id, versao, conteudo: content, notas: input.notas, reexibir: input.reexibir, publicadoPor: actorId, publicadoEm: new Date() })
    } catch (error) {
        failure = error
    }
    if (!created) {
        // Devolve o guia ao estado lido: a versão não foi gravada.
        await store
            .update(guide.id, claimed.rev, { ultimaVersao: guide.ultimaVersao, versaoAtiva: guide.versaoAtiva, rascunho: guide.rascunho, rascunhoPor: guide.rascunhoPor, rascunhoEm: guide.rascunhoEm, alvosAusentes: guide.alvosAusentes, ativo: guide.ativo })
            .catch(() => undefined)
        if (failure) throw failure
        throw conflict()
    }
    await audit(actorId, id, "PUBLICAR", { versaoAtiva: guide.versaoAtiva, ...guideContentDigest(vigente) }, { versao, notas: input.notas, reexibir: input.reexibir, ...guideContentDigest(content) })
    guideLog().info({ by: actorId, guideId: id, versao }, "[guides] Nova versão do guia publicada")
    await notify(id)
    return { versao, rev: claimed.rev }
}

/** Tornar ativa: reativa uma versão do histórico (sem criar outra). Não reexibe o guia para quem já viu. */
export async function activateGuideVersion(id: string, versao: number, rev: number, actorId: string): Promise<{ versao: number; rev: number }> {
    const guide = await loadGuide(id)
    assertEditable(guide, rev)
    if (guide.versaoAtiva === versao) throw new DomainError(400, "Esta já é a versão vigente.", "GUIDE_UNCHANGED")
    if (!(await options().store.findVersion(guide.id, versao))) throw new DomainError(404, GUIDE_MESSAGES.versionNotFound, "NOT_FOUND")
    const updated = await updateOrConflict(guide.id, rev, { versaoAtiva: versao })
    await audit(actorId, id, "ATIVAR_VERSAO", { versaoAtiva: guide.versaoAtiva }, { versaoAtiva: versao })
    guideLog().info({ by: actorId, guideId: id, de: guide.versaoAtiva, para: versao }, "[guides] Versão ativa trocada")
    await notify(id)
    return { versao, rev: updated.rev }
}

/** Ativar/desativar e arquivar/desarquivar. Arquivar desativa e libera a rota; desarquivar com a rota ocupada → 409. */
export async function setGuideStatus(id: string, input: { rev: number; ativo?: boolean; arquivado?: boolean }, actorId: string): Promise<{ rev: number }> {
    const guide = await loadGuide(id)
    if (guide.rev !== input.rev) throw conflict()
    const set: GuideUpdate = {}
    let acao = "ATUALIZAR"
    if (input.arquivado !== undefined && input.arquivado !== guide.arquivado) {
        set.arquivado = input.arquivado
        set.ativo = false
        acao = input.arquivado ? "ARQUIVAR" : "RESTAURAR"
    } else if (input.ativo !== undefined && input.ativo !== guide.ativo) {
        if (guide.arquivado) throw new DomainError(409, GUIDE_MESSAGES.archived, "GUIDE_ARCHIVED")
        if (input.ativo && guide.versaoAtiva == null) throw new DomainError(400, GUIDE_MESSAGES.notPublished, "GUIDE_NOT_PUBLISHED")
        set.ativo = input.ativo
        acao = input.ativo ? "ATIVAR" : "DESATIVAR"
    } else {
        return { rev: guide.rev }
    }
    const updated = await updateOrConflict(guide.id, input.rev, set)
    await audit(actorId, id, acao, { ativo: guide.ativo, arquivado: guide.arquivado }, { ativo: updated.ativo, arquivado: updated.arquivado })
    await notify(id)
    return { rev: updated.rev }
}

/** Guias de fábrica: o aviso da última falha (ou `null`). Nunca lança. */
export async function ensureFactoryGuides(): Promise<string | null> {
    try {
        return (await options().ensureFactory?.()) ?? null
    } catch (error) {
        guideLog().warn({ err: error }, "[guides] Falha ao preparar os guias de fábrica")
        return null
    }
}

// ---- Exibição na tela da pessoa ----

async function activeRuntime(guide: StoredGuide): Promise<{ runtime: GuideRuntimeDto; reexibir: boolean } | null> {
    if (!guide.ativo || guide.arquivado || guide.versaoAtiva == null) return null
    const record = await options().store.findVersion(guide.id, guide.versaoAtiva)
    const conteudo = record ? normalizeGuideContent(record.conteudo, { guideId: guide.id, versao: record.versao }) : null
    if (!record || !conteudo) return null
    return { runtime: { id: guide.id, rota: guide.rota, versao: record.versao, conteudo }, reexibir: Boolean(record.reexibir) }
}

/** Abre sozinho: nunca viu, ou a versão ativa foi publicada com "Mostrar de novo" e é posterior à vista. */
export function shouldAutoShow(view: { versaoVista: number } | null, active: { versao: number; reexibir: boolean }): boolean {
    if (!view) return true
    return active.reexibir && active.versao > view.versaoVista
}

/**
 * Guia ativo da tela (pelo caminho real) e se ele abre sozinho. Numa aba com caminho próprio vale o guia da aba; sem
 * ele, o da tela (reserva). Nunca lança: erro vira "sem guia" e vai para o log.
 */
export async function getCurrentGuide(caminho: string, userId: string): Promise<GuideCurrentDto> {
    const app = options()
    const padrao = app.catalog.matchRoute(caminho)
    if (!padrao) return { guia: null, exibirAgora: false }
    try {
        await ensureFactoryGuides()
        let guide: StoredGuide | null = null
        let active: Awaited<ReturnType<typeof activeRuntime>> = null
        for (const rota of app.catalog.routeChain(padrao)) {
            guide = await app.store.findActiveByRoute(rota)
            active = guide ? await activeRuntime(guide) : null
            if (active) break
        }
        if (!guide || !active) return { guia: null, exibirAgora: false }
        const view = await app.store.findView(userId, guide.id)
        return { guia: active.runtime, exibirAgora: shouldAutoShow(view, { versao: active.runtime.versao, reexibir: active.reexibir }) }
    } catch (error) {
        guideLog().warn({ err: error, caminho }, "[guides] Falha ao ler o guia da tela; seguindo sem guia")
        return { guia: null, exibirAgora: false }
    }
}

/** Versão ativa para reabrir pela lista de sessões (inativo, arquivado ou inexistente → 404). */
export async function getRuntimeGuide(id: string): Promise<GuideRuntimeDto> {
    const guide = await options().store.find(id)
    const active = guide ? await activeRuntime(guide) : null
    if (!active) throw notFound()
    return active.runtime
}

/** Guia aberto de fato na tela (nunca no prefetch): grava "já viu" com a maior versão e chama `onOpened`. */
export async function markGuideOpened<O = unknown>(id: string, versao: number, userId: string, companyId: string | null): Promise<O> {
    const runtime = await getRuntimeGuide(id)
    await options().store.markViewed(userId, runtime.id, Math.min(versao, runtime.versao), new Date())
    return (await options().onOpened?.({ guide: runtime, userId, companyId })) as O
}

/** Elementos do guia não encontrados na tela da pessoa: só os da versão ativa contam (aviso do editor). */
export async function reportMissingTargets(id: string, versao: number, alvos: readonly string[]): Promise<{ registrados: number }> {
    const runtime = await getRuntimeGuide(id)
    if (runtime.versao !== versao) return { registrados: 0 }
    const known = new Set(runtime.conteudo.passos.flatMap((step) => step.alvos))
    const valid = [...new Set(alvos)].filter((alvo) => known.has(alvo))
    const now = new Date()
    for (const alvo of valid) await options().store.recordMissingTarget(runtime.id, alvo, versao, now, MISSING_TARGETS_MAX)
    if (valid.length) guideLog().warn({ guideId: runtime.id, versao, alvos: valid }, "[guides] Elemento do guia não encontrado na tela")
    return { registrados: valid.length }
}

// ---- Teste e rotas ----

export const testGuias: IntegrationTester = async ({ emit }) => {
    const aviso = await ensureFactoryGuides()
    if (aviso) emit("warn", aviso)
    const guides = await listGuides("ativos")
    const missing = guides.filter((guide) => guide.alvosAusentes > 0).length
    emit(guides.length ? "success" : "warn", guides.length ? `${guides.length} guia(s) ativo(s)` : "Nenhum guia ativo: nenhuma tela mostra guia")
    if (missing) emit("warn", `${missing} guia(s) apontam para elemento não encontrado na última verificação`)
    return guides.length ? "Guias ativos" : "Sem guias ativos"
}

const validVersion = (raw: unknown) => {
    const versao = Number(raw)
    return Number.isInteger(versao) && versao >= 1 ? versao : null
}

/** Rotas da integração (`/api/integrations/guides/*`). Ver exige `view`; o resto, `edit`. */
export function guiasRoutes(): IntegrationRoute[] {
    const schemas = () => options().schemas
    return [
        route("GET", "guides/elementos", async ({ request }) => okResponse(listGuideTargets(new URL(request.url).searchParams.get("rota") ?? ""))),
        route("GET", "guides/rotas", async () => okResponse(await listGuideRoutes())),
        route("GET", "guides/guias", async ({ request }) => {
            const query = guideListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
            const aviso = await ensureFactoryGuides()
            return okResponse({ guias: await listGuides(query.success ? query.data.situacao : "todos"), aviso })
        }),
        route("POST", "guides/guias", async ({ request, actor }) => {
            const body = await parseBody(request, schemas().guideCreateSchema)
            if (!body.ok) return body.response
            return okResponse(await createGuide(body.data, actor.id), { status: 201 })
        }),
        route("GET", "guides/guias/:id", async ({ params }) => okResponse(await getGuideDetail(params.id!))),
        route("PATCH", "guides/guias/:id", async ({ request, params, actor }) => {
            const body = await parseBody(request, guideStatusSchema)
            if (!body.ok) return body.response
            return okResponse(await setGuideStatus(params.id!, body.data, actor.id))
        }),
        route("PUT", "guides/guias/:id/rascunho", async ({ request, params, actor }) => {
            const body = await parseBody(request, schemas().guideDraftSchema)
            if (!body.ok) return body.response
            return okResponse(await saveGuideDraft(params.id!, body.data, actor.id))
        }),
        route("DELETE", "guides/guias/:id/rascunho", async ({ request, params, actor }) => {
            const rev = Number(new URL(request.url).searchParams.get("rev"))
            if (!Number.isInteger(rev) || rev < 0) return failResponse(400, "Revisão inválida", "VALIDATION_ERROR")
            return okResponse(await discardGuideDraft(params.id!, rev, actor.id))
        }),
        route("POST", "guides/guias/:id/versoes", async ({ request, params, actor }) => {
            const body = await parseBody(request, schemas().guidePublishSchema)
            if (!body.ok) return body.response
            return okResponse(await publishGuide(params.id!, body.data, actor.id), { status: 201 })
        }),
        route("GET", "guides/guias/:id/versoes/:versao", async ({ params }) => {
            const versao = validVersion(params.versao)
            if (versao === null) return failResponse(400, "Versão inválida", "VALIDATION_ERROR")
            const found = await getGuideVersion(params.id!, versao)
            return found ? okResponse(found) : failResponse(404, "Versão não encontrada", "NOT_FOUND")
        }),
        route("POST", "guides/guias/:id/versoes/:versao/ativar", async ({ request, params, actor }) => {
            const versao = validVersion(params.versao)
            if (versao === null) return failResponse(400, "Versão inválida", "VALIDATION_ERROR")
            const body = await parseBody(request, guideActivateVersionSchema)
            if (!body.ok) return body.response
            return okResponse(await activateGuideVersion(params.id!, versao, body.data.rev, actor.id))
        }),
    ]
}

export function guiasServer<O>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & GuiasServerOptions<O>): IntegrationServerAdapter {
    const { store, catalog, schemas, ensureFactory, onOpened, auditEntity, logger, ...rest } = extension
    configureGuiasServer<O>({ store, catalog, schemas, ensureFactory, onOpened, auditEntity, logger })
    return defineIntegrationServer({ id: GUIAS_INTEGRATION_ID, tester: testGuias, ...rest, routes: [...guiasRoutes(), ...(rest.routes ?? [])] })
}
