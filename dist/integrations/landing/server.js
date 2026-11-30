import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { hasRuntime, runtime } from "../../server/runtime.js";
import { DomainError, failResponse, okResponse, parseBody, recordAudit, route } from "../../server/services.js";
import { moduleLogger } from "../shared/module-log.js";
import { LANDING_CONFLICT_MESSAGE, LANDING_INTEGRATION_ID, LANDING_NOTES_MAX, LANDING_PUBLISHED_EVENT, LANDING_UNCHANGED_MESSAGE, landingPublishSchemaFor, sameContentBySchema, } from "./index.js";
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
        return parsed.data;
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
    const app = options();
    try {
        const [record] = await app.store.list(1);
        return (record ? normalize(record) : app.defaultContent);
    }
    catch (error) {
        log().warn({ err: error }, "[landing] Falha ao ler a versão vigente; usando o conteúdo de fábrica");
        return app.defaultContent;
    }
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
export async function publishLandingVersion(input, actorId) {
    const app = options();
    const [previous] = await app.store.list(1);
    const current = previous ? normalize(previous) : app.defaultContent;
    if (same(current, input.conteudo))
        throw new DomainError(400, LANDING_UNCHANGED_MESSAGE, "LANDING_UNCHANGED");
    const versao = (previous?.versao ?? 0) + 1;
    const created = await app.store.create({ versao, conteudo: input.conteudo, notas: input.notas, publicadoPor: actorId, publicadoEm: new Date() });
    if (!created)
        throw new DomainError(409, LANDING_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    await app.onPublished?.(versao);
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "LandingPage",
        entidadeId: String(versao),
        acao: "PUBLICAR",
        antes: { versao: previous?.versao ?? 0 },
        depois: { versao, notas: input.notas, ...(app.auditDetails?.(input.conteudo) ?? {}) },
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
/** Rotas da integração (`/api/integrations/landing/versions`). Ver exige `view`; publicar, `edit`. */
export function landingRoutes() {
    return [
        route("GET", "landing/versions", async ({ request }) => {
            const raw = new URL(request.url).searchParams.get("versao");
            if (raw === null)
                return okResponse(await getLandingOverview());
            const versao = Number(raw);
            if (!Number.isInteger(versao) || versao < 1)
                return failResponse(400, "Versão inválida", "VALIDATION_ERROR");
            const found = await getLandingVersion(versao);
            return found ? okResponse(found) : failResponse(404, "Versão não encontrada", "NOT_FOUND");
        }),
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
    const { store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger, ...rest } = extension;
    configureLandingServer({ store, contentSchema, storedContentSchema, defaultContent, same: sameFn, auditDetails, publisherNames, onPublished, auditEntity, notesMax, logger });
    return defineIntegrationServer({ id: LANDING_INTEGRATION_ID, tester: testLanding, ...rest, routes: [...landingRoutes(), ...(rest.routes ?? [])] });
}
