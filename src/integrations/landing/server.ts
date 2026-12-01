import type { ZodType } from "zod"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { hasRuntime, runtime, type IntegrationsActor } from "../../server/runtime"
import { DomainError, failResponse, okResponse, parseBody, recordAudit, route } from "../../server/services"
import type { IntegrationTester } from "../../server/tester"
import { moduleLogger, type ModuleFallbackLogger } from "../shared/module-log"
import { landingDocumentSchemas } from "./document/schema"
import type { LandingDocument, LandingKitModel } from "./document/definition"
import {
    LANDING_CONFLICT_MESSAGE,
    LANDING_INTEGRATION_ID,
    LANDING_NOTES_MAX,
    LANDING_PUBLISHED_EVENT,
    LANDING_UNCHANGED_MESSAGE,
    landingDraftCssSchema,
    landingDraftPatchSchema,
    landingEditorPublishSchema,
    landingHeartbeatSchema,
    landingAiApplySchema,
    landingAiBlockRequestSchema,
    landingAiPageRequestSchema,
    LANDING_AI_AGENTS,
    LANDING_AI_AGENT_DEFAULTS,
    landingAiAgentSettingsSchema,
    type LandingAiAgentKind,
    landingLockSchema,
    LANDING_CSS_FAILED_MESSAGE,
    LANDING_DRAFT_CHANGED_MESSAGE,
    LANDING_EDITOR_EVENTS,
    landingPublishSchemaFor,
    landingRestoreSchema,
    sameContentBySchema,
    type LandingAbilities,
    type LandingCssDto,
    type LandingDraftDto,
    type LandingEditorStateDto,
    type LandingOverviewDto,
    type LandingVersionDto,
    type LandingVersionSummary,
} from "./index"
import { diffLandingDocuments, formatLandingDiff, hasLandingChanges } from "./document/diff"
import { getLandingDraft, landingDraftSummary, markDraftPublished, patchLandingDraft, publishEditorEvent, readStoredDocument, validateDraftDocument, requireAbility, resetLandingDraft, type LandingEditorDeps, type LandingEditorServerOptions } from "./server/editor"
import { sanitizeDocumentSlots } from "./server/sanitize"
import { uploadLandingFile, type LandingFilePurpose, type LandingFileStore } from "./server/files"
import { type LandingAiOptions, applyLandingProposal, discardLandingProposal, getProposal, landingAiAvailability, landingConversation, listOpenProposals, requestBlockDesign, requestPageDesign, saveLandingAiSettings, undoLandingProposal } from "./server/ai"
import { acquireLandingLock, assertUnlocked, heartbeatLandingLocks, listLandingLocks, releaseExpiredLandingLocks, releaseLandingLock } from "./server/locks"

export * from "./server/editor"
export * from "./server/css"
export * from "./server/sanitize"
export * from "./server/history"
export * from "./server/stores"
export * from "./server/locks"
export * from "./server/files"
export * from "./server/ai"
export { assertModelReadsFiles, parseJsonAnswer, type LandingAiFile, type LandingAiGenerate, type LandingAiGenerateInput } from "./server/ai-generate"

/**
 * Servidor da Landing Page: publicação de versões imutáveis (400 com o conteúdo igual ao da vigente, ou ao de fábrica
 * sem publicação; 409 quando outra publicação ganhou a corrida), leitura da vigente e do histórico e o conteúdo da
 * página pública, que NUNCA lança (banco fora do ar = conteúdo de fábrica). O app injeta o armazenamento, o schema e o
 * conteúdo de fábrica, os nomes de quem publicou e o resumo da auditoria.
 *
 * Com `editor` (documento por blocos do kit do app), há também o rascunho no servidor, o CSS compilado e as rotas do
 * editor (`landing/editor`, `landing/draft...`). Sem ele, tudo continua como antes (compatível com o Zaturno).
 */

export interface StoredLandingVersion {
    versao: number
    conteudo: unknown
    notas?: string | null
    publicadoPor: string
    publicadoEm: Date | string
    /** CSS compilado da versão (editor por blocos). */
    css?: string | null
    cssHash?: string | null
}

export interface LandingStore {
    /** Versões da mais nova para a mais antiga (no máximo `limit`). */
    list(limit: number): Promise<StoredLandingVersion[]>
    find(versao: number): Promise<StoredLandingVersion | null>
    /** Cria a versão; `false` quando a versão já existe (outra publicação ganhou a corrida). */
    create(record: StoredLandingVersion): Promise<boolean>
}

export interface LandingServerOptions<C = unknown> {
    store: LandingStore
    /** Schema do conteúdo na publicação (o mesmo da tela e das ferramentas). */
    contentSchema: ZodType<C>
    /** Leitura do que está gravado (pode completar versões antigas); padrão: `contentSchema`. */
    storedContentSchema?: ZodType<C>
    /** Conteúdo de fábrica: vale sem publicação e no lugar de uma versão gravada inválida. */
    defaultContent: C
    /** Mesmo conteúdo? Padrão: comparação estável depois do `contentSchema`. */
    same?(a: C, b: C): boolean
    /** Resumo do conteúdo gravado na auditoria (nunca o conteúdo inteiro). */
    auditDetails?(content: C): Record<string, unknown>
    publisherNames?(ids: string[]): Promise<Map<string, string>>
    onPublished?(versao: number): Promise<void> | void
    /** Entidade da auditoria (padrão `LandingPage`). */
    auditEntity?: string
    notesMax?: number
    /** Logger das leituras feitas fora da central (página pública). */
    logger?: ModuleFallbackLogger
    /** Editor por blocos (prévia editável, rascunho no servidor). */
    editor?: LandingEditorServerOptions
}

/** Opções de conteúdo do modo editor, derivadas do kit: schema do documento, leitura com migração e o de fábrica. */
export function landingEditorContentOptions(model: LandingKitModel): Pick<LandingServerOptions<LandingDocument>, "contentSchema" | "storedContentSchema" | "defaultContent"> {
    const schemas = landingDocumentSchemas(model)
    return { contentSchema: schemas.document, storedContentSchema: schemas.storedDocument, defaultContent: model.fabrica }
}

let configured: LandingServerOptions | null = null

/** Registra as opções do módulo (o adaptador `landingServer` também registra). Leituras públicas não precisam da central. */
export function configureLandingServer<C>(options: LandingServerOptions<C>): void {
    configured = options as unknown as LandingServerOptions
}

function options(): LandingServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/landing: registre configureLandingServer({ ... }) ou landingServer({ ... })")
    return configured
}

const log = () => moduleLogger({ module: LANDING_INTEGRATION_ID }, configured?.logger)

/** Conteúdo gravado passa pelo schema; inválido (ex.: schema mudou depois) vira o de fábrica, com aviso no log. */
function normalize(record: Pick<StoredLandingVersion, "versao" | "conteudo">): unknown {
    const app = options()
    const parsed = (app.storedContentSchema ?? app.contentSchema).safeParse(record.conteudo)
    if (parsed.success) return app.editor ? sanitizeDocumentSlots(parsed.data as LandingDocument) : parsed.data
    log().warn({ versao: record.versao, issues: parsed.error.issues.length }, "[landing] Conteúdo da versão inválido; usando o de fábrica")
    return app.defaultContent
}

async function names(ids: string[]): Promise<Map<string, string>> {
    return (await options().publisherNames?.([...new Set(ids)])) ?? new Map()
}

function summary(record: StoredLandingVersion, byId: Map<string, string>): LandingVersionSummary {
    return {
        versao: record.versao,
        publicadoEm: new Date(record.publicadoEm).toISOString(),
        publicadoPor: record.publicadoPor,
        publicadoPorNome: byId.get(record.publicadoPor) ?? null,
        notas: record.notas ?? "",
    }
}

function full(record: StoredLandingVersion, byId: Map<string, string>): LandingVersionDto {
    return { ...summary(record, byId), conteudo: normalize(record) }
}

function same(a: unknown, b: unknown): boolean {
    const app = options()
    return app.same ? app.same(a, b) : sameContentBySchema(app.contentSchema, a, b)
}

/**
 * Conteúdo da página pública: o da versão vigente ou, sem publicação, o de fábrica. NUNCA lança: com o banco fora do
 * ar a página continua no ar, com o conteúdo de fábrica.
 */
export async function getCurrentLandingContent<C = unknown>(): Promise<C> {
    return (await getCurrentLandingPage<C>()).conteudo
}

/**
 * Conteúdo vigente e o CSS compilado da versão. Sem CSS gravado (conteúdo de fábrica ou versão do formato antigo), o
 * editor por blocos compila na hora (com cache por hash). NUNCA lança: sem banco ou sem compilador, CSS vazio.
 */
export async function getCurrentLandingPage<C = unknown>(): Promise<{ versao: number; conteudo: C; css: string }> {
    const app = options()
    let page: { versao: number; conteudo: C; css: string }
    try {
        const [record] = await app.store.list(1)
        page = record ? { versao: record.versao, conteudo: normalize(record) as C, css: record.css ?? "" } : { versao: 0, conteudo: app.defaultContent as C, css: "" }
    } catch (error) {
        log().warn({ err: error }, "[landing] Falha ao ler a versão vigente; usando o conteúdo de fábrica")
        page = { versao: 0, conteudo: app.defaultContent as C, css: "" }
    }
    if (!page.css && app.editor?.css) {
        try {
            page.css = (await app.editor.css.compile(page.conteudo as LandingDocument)).css
        } catch (error) {
            log().warn({ err: error }, "[landing] Falha ao gerar o estilo da página; seguindo sem os estilos do editor")
        }
    }
    return page
}

export async function getLandingVersion<C = unknown>(versao: number): Promise<LandingVersionDto<C> | null> {
    const record = await options().store.find(versao)
    return record ? (full(record, await names([record.publicadoPor])) as LandingVersionDto<C>) : null
}

/** Vigente + histórico (as 200 últimas), para o card da integração. */
export async function getLandingOverview<C = unknown>(): Promise<LandingOverviewDto<C>> {
    const records = await options().store.list(200)
    const byId = await names(records.map((record) => record.publicadoPor))
    const current = records[0]
    return { vigente: current ? (full(current, byId) as LandingVersionDto<C>) : null, historico: records.map((record) => summary(record, byId)) }
}

/**
 * Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. A página pública passa
 * a usar a nova versão no próximo carregamento.
 */
export async function publishLandingVersion(input: { conteudo: unknown; notas: string; css?: string | null; cssHash?: string | null }, actorId: string, extraAudit: Record<string, unknown> = {}): Promise<{ versao: number }> {
    const app = options()
    const [previous] = await app.store.list(1)
    const current = previous ? normalize(previous) : app.defaultContent
    if (same(current, input.conteudo)) throw new DomainError(400, LANDING_UNCHANGED_MESSAGE, "LANDING_UNCHANGED")
    const versao = (previous?.versao ?? 0) + 1
    const created = await app.store.create({ versao, conteudo: input.conteudo, notas: input.notas, publicadoPor: actorId, publicadoEm: new Date(), ...(input.css !== undefined ? { css: input.css, cssHash: input.cssHash ?? null } : {}) })
    if (!created) throw new DomainError(409, LANDING_CONFLICT_MESSAGE, "VERSION_CONFLICT")
    await app.onPublished?.(versao)
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "LandingPage",
        entidadeId: String(versao),
        acao: "PUBLICAR",
        antes: { versao: previous?.versao ?? 0 },
        depois: { versao, notas: input.notas, ...(app.auditDetails?.(input.conteudo) ?? {}), ...extraAudit },
    })
    log().info({ by: actorId, versao }, "[landing] Nova versão da página de apresentação publicada")
    try {
        if (hasRuntime()) await runtime().realtime?.trigger(integrationDebugChannel(LANDING_INTEGRATION_ID), LANDING_PUBLISHED_EVENT, { versao })
    } catch (error) {
        log().warn({ err: error }, "[landing] Falha ao avisar a publicação em tempo real")
    }
    return { versao }
}

export const testLanding: IntegrationTester = async ({ emit }) => {
    const { vigente } = await getLandingOverview()
    emit("success", vigente ? `Versão vigente: ${vigente.versao}` : "Nenhuma versão publicada: a página de apresentação usa os textos de fábrica")
    return vigente ? "Página de apresentação publicada" : "Página de apresentação com os textos de fábrica"
}

// ── Editor por blocos ─────────────────────────────────────────────────────────

/** Dependências do editor a partir das opções registradas. */
export function landingEditorDeps(): LandingEditorDeps {
    const app = options()
    if (!app.editor) throw new Error("@nandobfer/integracoes/landing: o editor por blocos não está configurado (opção `editor`)")
    const editor = app.editor
    return {
        editor,
        logger: app.logger,
        names,
        current: async () => {
            const [record] = await app.store.list(1)
            return record ? { versao: record.versao, documento: normalize(record) as LandingDocument } : { versao: 0, documento: structuredClone(editor.model.fabrica) }
        },
    }
}

/** Estado do editor para quem já tem a capacidade de ver (tela e MCP): vigente, histórico, documento e rascunho. */
export async function landingEditorState(deps: LandingEditorDeps, actor: IntegrationsActor, capacidades: LandingAbilities): Promise<LandingEditorStateDto> {
    const overview = await getLandingOverview<LandingDocument>()
    const current = await deps.current()
    return {
        capacidades,
        vigente: overview.vigente ? { versao: overview.vigente.versao, publicadoEm: overview.vigente.publicadoEm, publicadoPor: overview.vigente.publicadoPor, publicadoPorNome: overview.vigente.publicadoPorNome, notas: overview.vigente.notas } : null,
        historico: overview.historico,
        documentoVigente: sanitizeDocumentSlots(current.documento),
        rascunho: capacidades.editar ? await getLandingDraft(deps, actor.id) : null,
    }
}

async function editorState(request: Request, actor: IntegrationsActor): Promise<LandingEditorStateDto> {
    const deps = landingEditorDeps()
    const capacidades = await requireAbility(deps, request, actor, "ver")
    return landingEditorState(deps, actor, capacidades)
}

/** Restaura uma versão publicada no rascunho (`RESTAURAR`); 404 sem a versão. Quem chama confere a capacidade de editar. */
export async function restoreLandingDraft(deps: LandingEditorDeps, versao: number, actor: IntegrationsActor): Promise<LandingDraftDto> {
    const version = await getLandingVersion<LandingDocument>(versao)
    if (!version) throw new DomainError(404, "Versão não encontrada", "NOT_FOUND")
    const draft = await resetLandingDraft(deps, { documento: version.conteudo, acao: "restaurar", descricao: `Restaurou a versão ${version.versao} no rascunho` }, actor)
    await recordAudit({ userId: actor.id, entidade: deps.editor.draftAuditEntity ?? "LandingRascunho", entidadeId: "rascunho", acao: "RESTAURAR", depois: { versao: version.versao, revisao: draft.revisao } })
    return draft
}

/** Volta o rascunho à vigente (ou ao de fábrica) (`DESCARTAR`). Quem chama confere a capacidade de publicar. */
export async function discardLandingDraft(deps: LandingEditorDeps, actor: IntegrationsActor, options: { revisao?: number } = {}): Promise<LandingDraftDto> {
    const current = await deps.current()
    const draft = await resetLandingDraft(deps, { revisao: options.revisao, documento: current.documento, baseVersao: current.versao, acao: "descartar", descricao: current.versao ? `Descartou o rascunho e voltou à versão ${current.versao}` : "Descartou o rascunho e voltou ao conteúdo de fábrica" }, actor)
    await recordAudit({ userId: actor.id, entidade: deps.editor.draftAuditEntity ?? "LandingRascunho", entidadeId: "rascunho", acao: "DESCARTAR", depois: { versao: current.versao, revisao: draft.revisao } })
    return draft
}

/**
 * Publica o rascunho GRAVADO (não o que o cliente manda). Guardas antes de qualquer escrita: revisão igual à revisada,
 * regras e schema, slots, conteúdo diferente do vigente e o CSS compilado. Depois: versão, auditoria, rascunho com a
 * nova base e os avisos em tempo real.
 */
export async function publishLandingDraft(deps: LandingEditorDeps, input: { revisao: number; notas: string }, actor: IntegrationsActor): Promise<{ versao: number }> {
    const record = await deps.editor.drafts.get()
    if (!record || record.revisao !== input.revisao) throw new DomainError(409, LANDING_DRAFT_CHANGED_MESSAGE, "DRAFT_CHANGED")
    const draft = readStoredDocument(deps, record.documento)
    const allSlots = draft.secoes.flatMap((section) => section.blocos.map((block) => block.id))
    const doc = validateDraftDocument(deps.editor.model, draft, allSlots)
    const current = await deps.current()
    const diff = diffLandingDocuments(current.documento, doc)
    if (!hasLandingChanges(diff)) throw new DomainError(400, LANDING_UNCHANGED_MESSAGE, "LANDING_UNCHANGED")
    let css: { css: string; hash: string } | null = null
    if (deps.editor.css) {
        try {
            css = await deps.editor.css.compile(doc)
        } catch (error) {
            log().error({ err: error }, "[landing] Falha ao compilar o CSS da publicação")
            throw new DomainError(422, LANDING_CSS_FAILED_MESSAGE, "CSS_FAILED")
        }
    }
    const resumo = formatLandingDiff(diff)
    const { versao } = await publishLandingVersion({ conteudo: doc, notas: input.notas, css: css?.css ?? null, cssHash: css?.hash ?? null }, actor.id, { resumo })
    await markDraftPublished(deps, versao, resumo, actor)
    const byId = await names([actor.id])
    await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.published, { versao, por: actor.id, porNome: byId.get(actor.id) ?? null })
    return { versao }
}

/**
 * Imagem enviada no editor (rota PÚBLICA do app, `/api/landing/imagens/<id>`): só imagens, nunca anexos. `null` quando
 * não existe (ou não é imagem).
 */
export async function getLandingImage(id: string): Promise<{ body: Buffer; contentType: string } | null> {
    const files = configured?.editor?.files
    if (!files || !/^[a-f0-9]{32}$/.test(id)) return null
    const record = await files.find(id)
    if (!record || record.finalidade !== "imagem") return null
    const file = await files.get(record.chave)
    return { body: file.body, contentType: record.tipo }
}

/** Configuração dos agentes da landing (abas em Integrações › Agentes, servidas pelo app). */
export async function getLandingAiSettings(kind: LandingAiAgentKind) {
    const deps = landingEditorDeps()
    const result = await landingAiAvailability(deps, kind)
    return { settings: result.settings, isDefault: result.isDefault, disponivel: result.disponivel, motivo: result.motivo }
}

export async function updateLandingAiSettings(kind: LandingAiAgentKind, input: unknown, actor: IntegrationsActor) {
    await saveLandingAiSettings(landingEditorDeps(), kind, input, actor)
    return getLandingAiSettings(kind)
}

export { LANDING_AI_AGENTS }

const AGENT_KINDS: Record<string, LandingAiAgentKind> = { bloco: "bloco", pagina: "pagina" }

/**
 * Rotas da configuração dos agentes da landing (`/api/integrations/landing-agents/:tipo`), para o app pendurar no hub
 * "Agentes" (`aiServerAdapters({ hub: { routes } })`): ver com a permissão de ver, gravar com a de editar o hub.
 */
export function landingAiSettingsRoutes(): IntegrationRoute[] {
    const kindOf = (value: string | undefined) => {
        const kind = value ? AGENT_KINDS[value] : undefined
        if (!kind) throw new DomainError(404, "Agente não encontrado", "NOT_FOUND")
        return kind
    }
    return [
        route("GET", "landing-agents/:kind", async ({ params }) => okResponse(await getLandingAiSettings(kindOf(params.kind)))),
        route("PUT", "landing-agents/:kind", async ({ request, params, actor }) => {
            const body = await request.json().catch(() => null)
            return okResponse(await updateLandingAiSettings(kindOf(params.kind), body, actor))
        }),
    ]
}

/**
 * Teste do hub "Agentes" para os agentes da landing (`aiServerAdapters({ agentsTester })`): para o Designer de bloco e o
 * Designer da página, confere se está ligado, se o provedor e o modelo estão escolhidos, se o provedor responde agora e
 * se o modelo, a variante e as reservas existem no catálogo dele. Verde com todos os ligados disponíveis, amarelo com
 * parte (ou nenhum ligado), vermelho com nenhum ligado disponível. Lê a configuração na hora do teste.
 */
export function landingAiAgentsTester(): IntegrationTester {
    return async (context) => {
        const { aiAgentsTester, agentAvailability, assertAgentCatalog } = await import("../ia/agents/server")
        const checks = async () => {
            const ai = configured?.editor?.ai
            if (!ai) return []
            return Promise.all(
                (["bloco", "pagina"] as const).map(async (kind) => {
                    const { settings } = await ai.loadSettings(kind)
                    const label = LANDING_AI_AGENTS[kind].label
                    const providerSettings = { ...settings, provider: settings.provider as Parameters<typeof agentAvailability>[0]["provider"] }
                    let availability = await agentAvailability(providerSettings, label)
                    if (settings.enabled && availability.available) {
                        try {
                            await assertAgentCatalog(providerSettings, settings.fallbacks)
                        } catch (error) {
                            availability = { available: false, reason: error instanceof Error ? error.message : "Modelo indisponível no provedor" }
                        }
                    }
                    return { label, enabled: settings.enabled, availability }
                }),
            )
        }
        return aiAgentsTester(checks)(context)
    }
}

/** Gancho do agendador interno: libera as travas vencidas do editor (sem editor ou sem travas, nada). */
export async function releaseExpiredLandingEditorLocks(): Promise<string[]> {
    if (!configured?.editor?.locks) return []
    return releaseExpiredLandingLocks(landingEditorDeps())
}

function editorRoutes(): IntegrationRoute[] {
    return [
        route("GET", "landing/editor", async ({ request, actor }) => okResponse(await editorState(request, actor))),
        route("GET", "landing/draft", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            return okResponse(await getLandingDraft(deps, actor.id))
        }),
        route("PATCH", "landing/draft", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            const body = await parseBody(request, landingDraftPatchSchema)
            if (!body.ok) return body.response
            const input = body.data
            return okResponse(await patchLandingDraft(deps, input, actor, { guard: (doc, ops) => assertUnlocked(deps, doc, ops, input.clientId) }))
        }),
        route("GET", "landing/locks", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            return okResponse(await listLandingLocks(deps))
        }),
        route("POST", "landing/locks", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            const body = await parseBody(request, landingLockSchema)
            if (!body.ok) return body.response
            const draft = await getLandingDraft(deps, actor.id)
            await acquireLandingLock(deps, body.data, actor, draft.documento)
            return okResponse(await listLandingLocks(deps))
        }),
        route("POST", "landing/locks/release", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            const body = await parseBody(request, landingLockSchema)
            if (!body.ok) return body.response
            await releaseLandingLock(deps, body.data)
            return okResponse({ ok: true })
        }),
        route("POST", "landing/files", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            const form = await request.formData().catch(() => null)
            const file = form?.get("arquivo")
            const finalidade = form?.get("finalidade")
            if (!(file instanceof File) || (finalidade !== "imagem" && finalidade !== "anexo")) return failResponse(400, "Envie um arquivo.", "VALIDATION_ERROR")
            await requireAbility(deps, request, actor, finalidade === "anexo" ? "ia" : "editar")
            return okResponse(await uploadLandingFile(deps, { file, finalidade: finalidade as LandingFilePurpose }, actor), { status: 201 })
        }),
        route("GET", "landing/ai", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            const [bloco, pagina, propostas, conversa] = await Promise.all([landingAiAvailability(deps, "bloco"), landingAiAvailability(deps, "pagina"), listOpenProposals(deps, actor.id), landingConversation(deps, actor.id)])
            return okResponse({ bloco: { disponivel: bloco.disponivel, motivo: bloco.motivo }, pagina: { disponivel: pagina.disponivel, motivo: pagina.motivo }, propostas, conversa })
        }),
        route("GET", "landing/ai/proposals/:id", async ({ request, actor, params }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            return okResponse(await getProposal(deps, params.id!, actor.id))
        }),
        route("POST", "landing/ai/block", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            const body = await parseBody(request, landingAiBlockRequestSchema)
            if (!body.ok) return body.response
            return okResponse(await requestBlockDesign(deps, body.data, actor), { status: 202 })
        }),
        route("POST", "landing/ai/page", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            const body = await parseBody(request, landingAiPageRequestSchema)
            if (!body.ok) return body.response
            return okResponse(await requestPageDesign(deps, body.data, actor), { status: 202 })
        }),
        route("POST", "landing/ai/proposals/:id/apply", async ({ request, actor, params }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            const body = await parseBody(request, landingAiApplySchema)
            if (!body.ok) return body.response
            return okResponse(await applyLandingProposal(deps, params.id!, body.data, actor))
        }),
        route("POST", "landing/ai/proposals/:id/discard", async ({ request, actor, params }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            await discardLandingProposal(deps, params.id!, actor, new URL(request.url).searchParams.get("motivo") === "cancelada" ? "cancelada" : "descartada")
            return okResponse({ ok: true })
        }),
        route("POST", "landing/ai/proposals/:id/undo", async ({ request, actor, params }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "ia")
            const body = await parseBody(request, landingHeartbeatSchema.pick({ clientId: true }))
            if (!body.ok) return body.response
            return okResponse(await undoLandingProposal(deps, params.id!, body.data.clientId, actor))
        }),
        route("POST", "landing/locks/heartbeat", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            const body = await parseBody(request, landingHeartbeatSchema)
            if (!body.ok) return body.response
            await heartbeatLandingLocks(deps, body.data)
            return okResponse({ ok: true })
        }),
        route(
            "POST",
            "landing/draft/css",
            async ({ request, actor }) => {
                const deps = landingEditorDeps()
                await requireAbility(deps, request, actor, "ver")
                const body = await parseBody(request, landingDraftCssSchema)
                if (!body.ok) return body.response
                const parsed = landingDocumentSchemas(deps.editor.model).storedDocument.safeParse(body.data.documento)
                if (!parsed.success) return failResponse(422, "Documento inválido para gerar o estilo", "VALIDATION_ERROR")
                if (!deps.editor.css) return okResponse<LandingCssDto>({ hash: "", css: "", classesInvalidas: [] })
                return okResponse<LandingCssDto>(await deps.editor.css.compile(sanitizeDocumentSlots(parsed.data)))
            },
            { action: "view" },
        ),
        route("GET", "landing/draft/summary", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            return okResponse(await landingDraftSummary(deps, actor.id))
        }),
        route("POST", "landing/draft/restore", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "editar")
            const body = await parseBody(request, landingRestoreSchema)
            if (!body.ok) return body.response
            return okResponse(await restoreLandingDraft(deps, body.data.versao, actor))
        }),
        route("POST", "landing/publish", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "publicar")
            const body = await parseBody(request, landingEditorPublishSchema)
            if (!body.ok) return body.response
            return okResponse(await publishLandingDraft(deps, body.data, actor), { status: 201 })
        }),
        route("POST", "landing/draft/discard", async ({ request, actor }) => {
            const deps = landingEditorDeps()
            await requireAbility(deps, request, actor, "publicar")
            return okResponse(await discardLandingDraft(deps, actor))
        }),
    ]
}

/** Rotas da integração (`/api/integrations/landing/versions`). Ver exige `view`; publicar, `edit`. */
export function landingRoutes(): IntegrationRoute[] {
    const versions: IntegrationRoute[] = [
        route("GET", "landing/versions", async ({ request, actor }) => {
            const app = options()
            if (app.editor) await requireAbility(landingEditorDeps(), request, actor, "ver")
            const raw = new URL(request.url).searchParams.get("versao")
            if (raw === null) return okResponse(await getLandingOverview())
            const versao = Number(raw)
            if (!Number.isInteger(versao) || versao < 1) return failResponse(400, "Versão inválida", "VALIDATION_ERROR")
            const found = await getLandingVersion(versao)
            return found ? okResponse(found) : failResponse(404, "Versão não encontrada", "NOT_FOUND")
        }),
    ]
    if (configured?.editor) return [...versions, ...editorRoutes()]
    return [
        ...versions,
        route("POST", "landing/versions", async ({ request, actor }) => {
            const app = options()
            const body = await parseBody(request, landingPublishSchemaFor(app.contentSchema, app.notesMax ?? LANDING_NOTES_MAX))
            if (!body.ok) return body.response
            return okResponse(await publishLandingVersion(body.data as { conteudo: unknown; notas: string }, actor.id), { status: 201 })
        }),
    ]
}

export function landingServer<C>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & LandingServerOptions<C>): IntegrationServerAdapter {
    const { store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger, editor, ...rest } = extension
    configureLandingServer<C>({ store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger, editor })
    return defineIntegrationServer({ id: LANDING_INTEGRATION_ID, tester: testLanding, ...rest, routes: [...landingRoutes(), ...(rest.routes ?? [])] })
}

/** Configuração dos agentes pelo core de IA da biblioteca (`ai_feature_settings`, auditada como `FeatureIA`). */
export function landingAiCoreSettings(): Pick<LandingAiOptions, "loadSettings" | "saveSettings"> {
    const keyOf = (kind: LandingAiAgentKind) => LANDING_AI_AGENTS[kind].key
    return {
        async loadSettings(kind) {
            const { loadAgentSettings } = await import("../ia/agents/server")
            const loaded = await loadAgentSettings(keyOf(kind), landingAiAgentSettingsSchema, LANDING_AI_AGENT_DEFAULTS)
            return { settings: loaded.settings, isDefault: loaded.isDefault }
        },
        async saveSettings(kind, settings, actorId) {
            const { loadAgentSettings, persistAgentSettings } = await import("../ia/agents/server")
            const before = await loadAgentSettings(keyOf(kind), landingAiAgentSettingsSchema, LANDING_AI_AGENT_DEFAULTS)
            await persistAgentSettings(keyOf(kind), settings, actorId, before)
        },
    }
}

/** Anexos dos pedidos à IA lidos do armazenamento de arquivos do editor (DOCX/ODT entram pelo PDF convertido). */
export function landingAiFileReader(files: LandingFileStore): NonNullable<LandingAiOptions["readFile"]> {
    return async (id) => {
        const record = await files.find(id)
        if (!record || record.finalidade !== "anexo") return null
        const key = record.chavePdf ?? record.chave
        const file = await files.get(key)
        return { nome: record.nome, tipo: record.chavePdf ? "application/pdf" : record.tipo, data: new Uint8Array(file.body) }
    }
}
