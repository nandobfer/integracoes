import { integrationDebugChannel } from "../../../core/definition.js";
import { runtime } from "../../../server/runtime.js";
import { DomainError, loggerFor, recordAudit } from "../../../server/services.js";
import { LEGAL_AI_BASE_CHANGED_MESSAGE, LEGAL_BASE_CHANGED_CODE, LEGAL_CONFLICT_MESSAGE, LEGAL_PUBLISHED_EVENT, LEGAL_VERSION_OUTDATED_CODE, LEGAL_VERSION_OUTDATED_MESSAGE, TERMOS_INTEGRATION_ID, } from "../index.js";
let configured = null;
export function configureTermosServer(options) {
    configured = options;
}
export function termosOptions() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/termos: registre termosServer({ ... }) no runtime");
    return configured;
}
export const termosLog = () => loggerFor({ integrationId: TERMOS_INTEGRATION_ID });
async function names(ids) {
    return (await termosOptions().publisherNames?.([...new Set(ids)])) ?? new Map();
}
function summary(record, byId) {
    return { versao: record.versao, publicadoEm: new Date(record.publicadoEm).toISOString(), publicadoPor: record.publicadoPor, publicadoPorNome: byId.get(record.publicadoPor) ?? null, notas: record.notas ?? "" };
}
function full(record, byId) {
    return { ...summary(record, byId), termosDeUso: record.termosDeUso, politicaPrivacidade: record.politicaPrivacidade };
}
export async function getLegalVersion(versao) {
    const record = await termosOptions().store.find(versao);
    return record ? full(record, await names([record.publicadoPor])) : null;
}
/** Versão vigente (texto completo) ou `null` sem publicação. */
export async function getCurrentLegal() {
    const [record] = await termosOptions().store.list(1);
    return record ? full(record, await names([record.publicadoPor])) : null;
}
/** Vigente + histórico (as `limit` últimas; padrão 200). */
export async function getLegalOverview(limit = 200) {
    const records = await termosOptions().store.list(limit);
    const byId = await names(records.map((record) => record.publicadoPor));
    const current = records[0];
    return { vigente: current ? full(current, byId) : null, historico: records.map((record) => summary(record, byId)) };
}
/** Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. */
export async function publishLegalVersion(input, actorId, publish = {}) {
    const app = termosOptions();
    const [previous] = await app.store.list(1);
    if (publish.expectedCurrent !== undefined && (previous?.versao ?? 0) !== publish.expectedCurrent)
        throw new DomainError(409, LEGAL_AI_BASE_CHANGED_MESSAGE, LEGAL_BASE_CHANGED_CODE);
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
        depois: { versao, notas: input.notas, tamanhoTermos: input.termosDeUso.length, tamanhoPrivacidade: input.politicaPrivacidade.length, ...(publish.audit ?? {}) },
    });
    termosLog().info({ by: actorId, versao, origem: publish.audit?.origem ?? "tela" }, "[termos] Nova versão dos termos publicada");
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(TERMOS_INTEGRATION_ID), LEGAL_PUBLISHED_EVENT, { versao });
    }
    catch (error) {
        termosLog().warn({ err: error instanceof Error ? error.message : String(error) }, "[termos] Falha ao avisar a publicação em tempo real");
    }
    return { versao };
}
/** Situação do usuário diante da versão vigente. */
export async function getMyLegal(userId) {
    const [aceite, vigente] = await Promise.all([termosOptions().store.readAcceptance(userId), getCurrentLegal()]);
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
    const app = termosOptions();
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
    termosLog().info({ userId, versao }, "[termos] Termos aceitos");
    return { versao, aceitoEm: aceitoEm.toISOString() };
}
