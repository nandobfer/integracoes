import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { hasRuntime, runtime } from "../../server/runtime.js";
import { DomainError, failResponse, okResponse, parseBody, recordAudit, route } from "../../server/services.js";
import { moduleLogger } from "../shared/module-log.js";
import { landingDocumentSchemas } from "./document/schema.js";
import { LANDING_CONFLICT_MESSAGE, LANDING_INTEGRATION_ID, LANDING_NOTES_MAX, LANDING_PUBLISHED_EVENT, LANDING_UNCHANGED_MESSAGE, landingDraftCssSchema, landingDraftPatchSchema, landingEditorPublishSchema, landingHeartbeatSchema, landingLockSchema, LANDING_CSS_FAILED_MESSAGE, LANDING_DRAFT_CHANGED_MESSAGE, LANDING_EDITOR_EVENTS, landingPublishSchemaFor, landingRestoreSchema, sameContentBySchema, } from "./index.js";
import { diffLandingDocuments, formatLandingDiff, hasLandingChanges } from "./document/diff.js";
import { getLandingDraft, landingDraftSummary, markDraftPublished, patchLandingDraft, publishEditorEvent, readStoredDocument, validateDraftDocument, requireAbility, resetLandingDraft } from "./server/editor.js";
import { sanitizeDocumentSlots } from "./server/sanitize.js";
import { uploadLandingFile } from "./server/files.js";
import { acquireLandingLock, assertUnlocked, heartbeatLandingLocks, listLandingLocks, releaseExpiredLandingLocks, releaseLandingLock } from "./server/locks.js";
export * from "./server/editor.js";
export * from "./server/css.js";
export * from "./server/sanitize.js";
export * from "./server/history.js";
export * from "./server/stores.js";
export * from "./server/locks.js";
export * from "./server/files.js";
/** Opções de conteúdo do modo editor, derivadas do kit: schema do documento, leitura com migração e o de fábrica. */
export function landingEditorContentOptions(model) {
    const schemas = landingDocumentSchemas(model);
    return { contentSchema: schemas.document, storedContentSchema: schemas.storedDocument, defaultContent: model.fabrica };
}
let configured = null;
/** Registra as opções do módulo (o adaptador `landingServer` também registra). Leituras públicas não precisam da central. */
export function configureLandingServer(options) {
    configured = options;
}
function options() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/landing: registre configureLandingServer({ ... }) ou landingServer({ ... })");
    return configured;
}
const log = () => moduleLogger({ module: LANDING_INTEGRATION_ID }, configured?.logger);
/** Conteúdo gravado passa pelo schema; inválido (ex.: schema mudou depois) vira o de fábrica, com aviso no log. */
function normalize(record) {
    const app = options();
    const parsed = (app.storedContentSchema ?? app.contentSchema).safeParse(record.conteudo);
    if (parsed.success)
        return app.editor ? sanitizeDocumentSlots(parsed.data) : parsed.data;
    log().warn({ versao: record.versao, issues: parsed.error.issues.length }, "[landing] Conteúdo da versão inválido; usando o de fábrica");
    return app.defaultContent;
}
async function names(ids) {
    return (await options().publisherNames?.([...new Set(ids)])) ?? new Map();
}
function summary(record, byId) {
    return {
        versao: record.versao,
        publicadoEm: new Date(record.publicadoEm).toISOString(),
        publicadoPor: record.publicadoPor,
        publicadoPorNome: byId.get(record.publicadoPor) ?? null,
        notas: record.notas ?? "",
    };
}
function full(record, byId) {
    return { ...summary(record, byId), conteudo: normalize(record) };
}
function same(a, b) {
    const app = options();
    return app.same ? app.same(a, b) : sameContentBySchema(app.contentSchema, a, b);
}
/**
 * Conteúdo da página pública: o da versão vigente ou, sem publicação, o de fábrica. NUNCA lança: com o banco fora do
 * ar a página continua no ar, com o conteúdo de fábrica.
 */
export async function getCurrentLandingContent() {
    return (await getCurrentLandingPage()).conteudo;
}
/**
 * Conteúdo vigente e o CSS compilado da versão. Sem CSS gravado (conteúdo de fábrica ou versão do formato antigo), o
 * editor por blocos compila na hora (com cache por hash). NUNCA lança: sem banco ou sem compilador, CSS vazio.
 */
export async function getCurrentLandingPage() {
    const app = options();
    let page;
    try {
        const [record] = await app.store.list(1);
        page = record ? { versao: record.versao, conteudo: normalize(record), css: record.css ?? "" } : { versao: 0, conteudo: app.defaultContent, css: "" };
    }
    catch (error) {
        log().warn({ err: error }, "[landing] Falha ao ler a versão vigente; usando o conteúdo de fábrica");
        page = { versao: 0, conteudo: app.defaultContent, css: "" };
    }
    if (!page.css && app.editor?.css) {
        try {
            page.css = (await app.editor.css.compile(page.conteudo)).css;
        }
        catch (error) {
            log().warn({ err: error }, "[landing] Falha ao gerar o estilo da página; seguindo sem os estilos do editor");
        }
    }
    return page;
}
export async function getLandingVersion(versao) {
    const record = await options().store.find(versao);
    return record ? full(record, await names([record.publicadoPor])) : null;
}
/** Vigente + histórico (as 200 últimas), para o card da integração. */
export async function getLandingOverview() {
    const records = await options().store.list(200);
    const byId = await names(records.map((record) => record.publicadoPor));
    const current = records[0];
    return { vigente: current ? full(current, byId) : null, historico: records.map((record) => summary(record, byId)) };
}
/**
 * Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. A página pública passa
 * a usar a nova versão no próximo carregamento.
 */
export async function publishLandingVersion(input, actorId, extraAudit = {}) {
    const app = options();
    const [previous] = await app.store.list(1);
    const current = previous ? normalize(previous) : app.defaultContent;
    if (same(current, input.conteudo))
        throw new DomainError(400, LANDING_UNCHANGED_MESSAGE, "LANDING_UNCHANGED");
    const versao = (previous?.versao ?? 0) + 1;
    const created = await app.store.create({ versao, conteudo: input.conteudo, notas: input.notas, publicadoPor: actorId, publicadoEm: new Date(), ...(input.css !== undefined ? { css: input.css, cssHash: input.cssHash ?? null } : {}) });
    if (!created)
        throw new DomainError(409, LANDING_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    await app.onPublished?.(versao);
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "LandingPage",
        entidadeId: String(versao),
        acao: "PUBLICAR",
        antes: { versao: previous?.versao ?? 0 },
        depois: { versao, notas: input.notas, ...(app.auditDetails?.(input.conteudo) ?? {}), ...extraAudit },
    });
    log().info({ by: actorId, versao }, "[landing] Nova versão da página de apresentação publicada");
    try {
        if (hasRuntime())
            await runtime().realtime?.trigger(integrationDebugChannel(LANDING_INTEGRATION_ID), LANDING_PUBLISHED_EVENT, { versao });
    }
    catch (error) {
        log().warn({ err: error }, "[landing] Falha ao avisar a publicação em tempo real");
    }
    return { versao };
}
export const testLanding = async ({ emit }) => {
    const { vigente } = await getLandingOverview();
    emit("success", vigente ? `Versão vigente: ${vigente.versao}` : "Nenhuma versão publicada: a página de apresentação usa os textos de fábrica");
    return vigente ? "Página de apresentação publicada" : "Página de apresentação com os textos de fábrica";
};
// ── Editor por blocos ─────────────────────────────────────────────────────────
/** Dependências do editor a partir das opções registradas. */
export function landingEditorDeps() {
    const app = options();
    if (!app.editor)
        throw new Error("@nandobfer/integracoes/landing: o editor por blocos não está configurado (opção `editor`)");
    const editor = app.editor;
    return {
        editor,
        logger: app.logger,
        names,
        current: async () => {
            const [record] = await app.store.list(1);
            return record ? { versao: record.versao, documento: normalize(record) } : { versao: 0, documento: structuredClone(editor.model.fabrica) };
        },
    };
}
async function editorState(request, actor) {
    const deps = landingEditorDeps();
    const capacidades = await requireAbility(deps, request, actor, "ver");
    const overview = await getLandingOverview();
    const current = await deps.current();
    return {
        capacidades,
        vigente: overview.vigente ? { versao: overview.vigente.versao, publicadoEm: overview.vigente.publicadoEm, publicadoPor: overview.vigente.publicadoPor, publicadoPorNome: overview.vigente.publicadoPorNome, notas: overview.vigente.notas } : null,
        historico: overview.historico,
        documentoVigente: sanitizeDocumentSlots(current.documento),
        rascunho: capacidades.editar ? await getLandingDraft(deps, actor.id) : null,
    };
}
/**
 * Publica o rascunho GRAVADO (não o que o cliente manda). Guardas antes de qualquer escrita: revisão igual à revisada,
 * regras e schema, slots, conteúdo diferente do vigente e o CSS compilado. Depois: versão, auditoria, rascunho com a
 * nova base e os avisos em tempo real.
 */
export async function publishLandingDraft(deps, input, actor) {
    const record = await deps.editor.drafts.get();
    if (!record || record.revisao !== input.revisao)
        throw new DomainError(409, LANDING_DRAFT_CHANGED_MESSAGE, "DRAFT_CHANGED");
    const draft = readStoredDocument(deps, record.documento);
    const allSlots = draft.secoes.flatMap((section) => section.blocos.map((block) => block.id));
    const doc = validateDraftDocument(deps.editor.model, draft, allSlots);
    const current = await deps.current();
    const diff = diffLandingDocuments(current.documento, doc);
    if (!hasLandingChanges(diff))
        throw new DomainError(400, LANDING_UNCHANGED_MESSAGE, "LANDING_UNCHANGED");
    let css = null;
    if (deps.editor.css) {
        try {
            css = await deps.editor.css.compile(doc);
        }
        catch (error) {
            log().error({ err: error }, "[landing] Falha ao compilar o CSS da publicação");
            throw new DomainError(422, LANDING_CSS_FAILED_MESSAGE, "CSS_FAILED");
        }
    }
    const resumo = formatLandingDiff(diff);
    const { versao } = await publishLandingVersion({ conteudo: doc, notas: input.notas, css: css?.css ?? null, cssHash: css?.hash ?? null }, actor.id, { resumo });
    await markDraftPublished(deps, versao, resumo, actor);
    const byId = await names([actor.id]);
    await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.published, { versao, por: actor.id, porNome: byId.get(actor.id) ?? null });
    return { versao };
}
/**
 * Imagem enviada no editor (rota PÚBLICA do app, `/api/landing/imagens/<id>`): só imagens, nunca anexos. `null` quando
 * não existe (ou não é imagem).
 */
export async function getLandingImage(id) {
    const files = configured?.editor?.files;
    if (!files || !/^[a-f0-9]{32}$/.test(id))
        return null;
    const record = await files.find(id);
    if (!record || record.finalidade !== "imagem")
        return null;
    const file = await files.get(record.chave);
    return { body: file.body, contentType: record.tipo };
}
/** Gancho do agendador interno: libera as travas vencidas do editor (sem editor ou sem travas, nada). */
export async function releaseExpiredLandingEditorLocks() {
    if (!configured?.editor?.locks)
        return [];
    return releaseExpiredLandingLocks(landingEditorDeps());
}
function editorRoutes() {
    return [
        route("GET", "landing/editor", async ({ request, actor }) => okResponse(await editorState(request, actor))),
        route("GET", "landing/draft", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            return okResponse(await getLandingDraft(deps, actor.id));
        }),
        route("PATCH", "landing/draft", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            const body = await parseBody(request, landingDraftPatchSchema);
            if (!body.ok)
                return body.response;
            const input = body.data;
            return okResponse(await patchLandingDraft(deps, input, actor, { guard: (doc, ops) => assertUnlocked(deps, doc, ops, input.clientId) }));
        }),
        route("GET", "landing/locks", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            return okResponse(await listLandingLocks(deps));
        }),
        route("POST", "landing/locks", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            const body = await parseBody(request, landingLockSchema);
            if (!body.ok)
                return body.response;
            const draft = await getLandingDraft(deps, actor.id);
            await acquireLandingLock(deps, body.data, actor, draft.documento);
            return okResponse(await listLandingLocks(deps));
        }),
        route("POST", "landing/locks/release", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            const body = await parseBody(request, landingLockSchema);
            if (!body.ok)
                return body.response;
            await releaseLandingLock(deps, body.data);
            return okResponse({ ok: true });
        }),
        route("POST", "landing/files", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            const form = await request.formData().catch(() => null);
            const file = form?.get("arquivo");
            const finalidade = form?.get("finalidade");
            if (!(file instanceof File) || (finalidade !== "imagem" && finalidade !== "anexo"))
                return failResponse(400, "Envie um arquivo.", "VALIDATION_ERROR");
            await requireAbility(deps, request, actor, finalidade === "anexo" ? "ia" : "editar");
            return okResponse(await uploadLandingFile(deps, { file, finalidade: finalidade }, actor), { status: 201 });
        }),
        route("POST", "landing/locks/heartbeat", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            const body = await parseBody(request, landingHeartbeatSchema);
            if (!body.ok)
                return body.response;
            await heartbeatLandingLocks(deps, body.data);
            return okResponse({ ok: true });
        }),
        route("POST", "landing/draft/css", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "ver");
            const body = await parseBody(request, landingDraftCssSchema);
            if (!body.ok)
                return body.response;
            const parsed = landingDocumentSchemas(deps.editor.model).storedDocument.safeParse(body.data.documento);
            if (!parsed.success)
                return failResponse(422, "Documento inválido para gerar o estilo", "VALIDATION_ERROR");
            if (!deps.editor.css)
                return okResponse({ hash: "", css: "", classesInvalidas: [] });
            return okResponse(await deps.editor.css.compile(sanitizeDocumentSlots(parsed.data)));
        }, { action: "view" }),
        route("GET", "landing/draft/summary", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            return okResponse(await landingDraftSummary(deps, actor.id));
        }),
        route("POST", "landing/draft/restore", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "editar");
            const body = await parseBody(request, landingRestoreSchema);
            if (!body.ok)
                return body.response;
            const version = await getLandingVersion(body.data.versao);
            if (!version)
                return failResponse(404, "Versão não encontrada", "NOT_FOUND");
            const draft = await resetLandingDraft(deps, { documento: version.conteudo, acao: "restaurar", descricao: `Restaurou a versão ${version.versao} no rascunho` }, actor);
            await recordAudit({ userId: actor.id, entidade: deps.editor.draftAuditEntity ?? "LandingRascunho", entidadeId: "rascunho", acao: "RESTAURAR", depois: { versao: version.versao, revisao: draft.revisao } });
            return okResponse(draft);
        }),
        route("POST", "landing/publish", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "publicar");
            const body = await parseBody(request, landingEditorPublishSchema);
            if (!body.ok)
                return body.response;
            return okResponse(await publishLandingDraft(deps, body.data, actor), { status: 201 });
        }),
        route("POST", "landing/draft/discard", async ({ request, actor }) => {
            const deps = landingEditorDeps();
            await requireAbility(deps, request, actor, "publicar");
            const current = await deps.current();
            const draft = await resetLandingDraft(deps, { documento: current.documento, baseVersao: current.versao, acao: "descartar", descricao: current.versao ? `Descartou o rascunho e voltou à versão ${current.versao}` : "Descartou o rascunho e voltou ao conteúdo de fábrica" }, actor);
            await recordAudit({ userId: actor.id, entidade: deps.editor.draftAuditEntity ?? "LandingRascunho", entidadeId: "rascunho", acao: "DESCARTAR", depois: { versao: current.versao, revisao: draft.revisao } });
            return okResponse(draft);
        }),
    ];
}
/** Rotas da integração (`/api/integrations/landing/versions`). Ver exige `view`; publicar, `edit`. */
export function landingRoutes() {
    const versions = [
        route("GET", "landing/versions", async ({ request, actor }) => {
            const app = options();
            if (app.editor)
                await requireAbility(landingEditorDeps(), request, actor, "ver");
            const raw = new URL(request.url).searchParams.get("versao");
            if (raw === null)
                return okResponse(await getLandingOverview());
            const versao = Number(raw);
            if (!Number.isInteger(versao) || versao < 1)
                return failResponse(400, "Versão inválida", "VALIDATION_ERROR");
            const found = await getLandingVersion(versao);
            return found ? okResponse(found) : failResponse(404, "Versão não encontrada", "NOT_FOUND");
        }),
    ];
    if (configured?.editor)
        return [...versions, ...editorRoutes()];
    return [
        ...versions,
        route("POST", "landing/versions", async ({ request, actor }) => {
            const app = options();
            const body = await parseBody(request, landingPublishSchemaFor(app.contentSchema, app.notesMax ?? LANDING_NOTES_MAX));
            if (!body.ok)
                return body.response;
            return okResponse(await publishLandingVersion(body.data, actor.id), { status: 201 });
        }),
    ];
}
export function landingServer(extension) {
    const { store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger, editor, ...rest } = extension;
    configureLandingServer({ store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger, editor });
    return defineIntegrationServer({ id: LANDING_INTEGRATION_ID, tester: testLanding, ...rest, routes: [...landingRoutes(), ...(rest.routes ?? [])] });
}
