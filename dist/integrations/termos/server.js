import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { runtime } from "../../server/runtime.js";
import { DomainError, failResponse, loggerFor, okResponse, parseBody, recordAudit, route } from "../../server/services.js";
import { LEGAL_CONFLICT_MESSAGE, LEGAL_PUBLISHED_EVENT, LEGAL_VERSION_OUTDATED_CODE, LEGAL_VERSION_OUTDATED_MESSAGE, TERMOS_INTEGRATION_ID, legalPublishSchema, } from "./index.js";
let configured = null;
function options() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/termos: registre termosServer({ ... }) no runtime");
    return configured;
}
const log = () => loggerFor({ integrationId: TERMOS_INTEGRATION_ID });
async function names(ids) {
    return (await options().publisherNames?.([...new Set(ids)])) ?? new Map();
}
function summary(record, byId) {
    return { versao: record.versao, publicadoEm: new Date(record.publicadoEm).toISOString(), publicadoPor: record.publicadoPor, publicadoPorNome: byId.get(record.publicadoPor) ?? null, notas: record.notas ?? "" };
}
function full(record, byId) {
    return { ...summary(record, byId), termosDeUso: record.termosDeUso, politicaPrivacidade: record.politicaPrivacidade };
}
export async function getLegalVersion(versao) {
    const record = await options().store.find(versao);
    return record ? full(record, await names([record.publicadoPor])) : null;
}
/** Versão vigente (texto completo) ou `null` sem publicação. */
export async function getCurrentLegal() {
    const [record] = await options().store.list(1);
    return record ? full(record, await names([record.publicadoPor])) : null;
}
/** Vigente + histórico (as 200 últimas). */
export async function getLegalOverview() {
    const records = await options().store.list(200);
    const byId = await names(records.map((record) => record.publicadoPor));
    const current = records[0];
    return { vigente: current ? full(current, byId) : null, historico: records.map((record) => summary(record, byId)) };
}
/** Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. */
export async function publishLegalVersion(input, actorId) {
    const app = options();
    const [previous] = await app.store.list(1);
    if (previous && previous.termosDeUso === input.termosDeUso && previous.politicaPrivacidade === input.politicaPrivacidade) {
        throw new DomainError(400, "Os textos são iguais aos da versão vigente", "LEGAL_UNCHANGED");
    }
    const versao = (previous?.versao ?? 0) + 1;
    const created = await app.store.create({ versao, termosDeUso: input.termosDeUso, politicaPrivacidade: input.politicaPrivacidade, notas: input.notas, publicadoPor: actorId, publicadoEm: new Date() });
    if (!created)
        throw new DomainError(409, LEGAL_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    await app.onPublished?.(versao);
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "Termos",
        entidadeId: String(versao),
        acao: "PUBLICAR",
        antes: { versao: previous?.versao ?? 0 },
        depois: { versao, notas: input.notas, tamanhoTermos: input.termosDeUso.length, tamanhoPrivacidade: input.politicaPrivacidade.length },
    });
    log().info({ by: actorId, versao }, "[termos] Nova versão dos termos publicada");
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(TERMOS_INTEGRATION_ID), LEGAL_PUBLISHED_EVENT, { versao });
    }
    catch (error) {
        log().warn({ err: error instanceof Error ? error.message : String(error) }, "[termos] Falha ao avisar a publicação em tempo real");
    }
    return { versao };
}
/** Situação do usuário diante da versão vigente. */
export async function getMyLegal(userId) {
    const [aceite, vigente] = await Promise.all([options().store.readAcceptance(userId), getCurrentLegal()]);
    return {
        vigente,
        versaoAceita: aceite?.versao ?? null,
        aceitoEm: aceite?.aceitoEm ? new Date(aceite.aceitoEm).toISOString() : null,
        aceiteNecessario: Boolean(vigente) && aceite?.versao !== vigente.versao,
    };
}
/**
 * Registra o aceite da versão vigente (`current`, lida sem cache pelo app). 409 se não for a vigente; 401 se o
 * usuário não existe mais ou foi desativado.
 */
export async function acceptLegal(versao, userId, current) {
    if (current < 1 || versao !== current)
        throw new DomainError(409, LEGAL_VERSION_OUTDATED_MESSAGE, LEGAL_VERSION_OUTDATED_CODE);
    const app = options();
    const aceitoEm = new Date();
    const before = await app.store.readAcceptance(userId);
    if (!(await app.store.writeAcceptance(userId, versao, aceitoEm)))
        throw new DomainError(401, "Sessão expirada", "UNAUTHENTICATED");
    await recordAudit({
        userId,
        entidade: app.acceptAuditEntity ?? "Usuario",
        entidadeId: userId,
        acao: "ACEITAR",
        antes: { aceiteTermos: before ? { versao: before.versao } : null },
        depois: { aceiteTermos: { versao, aceitoEm: aceitoEm.toISOString() } },
    });
    log().info({ userId, versao }, "[termos] Termos aceitos");
    return { versao, aceitoEm: aceitoEm.toISOString() };
}
export const testTermos = async ({ emit }) => {
    const vigente = await getCurrentLegal();
    emit(vigente ? "success" : "warn", vigente ? `Versão vigente: ${vigente.versao}` : "Nenhuma versão publicada: o cadastro de novos usuários fica fechado");
    return vigente ? "Termos publicados" : "Termos não publicados";
};
export const TERMOS_ROUTES = [
    route("GET", "termos/versions", async ({ request }) => {
        const raw = new URL(request.url).searchParams.get("versao");
        if (raw === null)
            return okResponse(await getLegalOverview());
        const versao = Number(raw);
        if (!Number.isInteger(versao) || versao < 1)
            return failResponse(400, "Versão inválida", "VALIDATION_ERROR");
        const found = await getLegalVersion(versao);
        return found ? okResponse(found) : failResponse(404, "Versão não encontrada", "NOT_FOUND");
    }),
    route("POST", "termos/versions", async ({ request, actor }) => {
        const body = await parseBody(request, legalPublishSchema);
        if (!body.ok)
            return body.response;
        return okResponse(await publishLegalVersion(body.data, actor.id), { status: 201 });
    }),
];
export function termosServer(extension) {
    const { store, publisherNames, onPublished, auditEntity, acceptAuditEntity, ...rest } = extension;
    configured = { store, publisherNames, onPublished, auditEntity, acceptAuditEntity };
    return defineIntegrationServer({ id: TERMOS_INTEGRATION_ID, tester: testTermos, ...rest, routes: [...TERMOS_ROUTES, ...(rest.routes ?? [])] });
}
