import { defineIntegrationServer } from "../../server/adapter.js";
import { DomainError, failResponse, okResponse, parseBody, route } from "../../server/services.js";
import { TERMOS_INTEGRATION_ID, legalAiAdjustSchema, legalAiPublishSchema, legalAiStartSchema, legalPublishSchema } from "./index.js";
import { adjustLegalAiProposal, answerLegalAiPendencies, answerLegalAiQuestion, cancelLegalAiTurn, discardLegalAiSession, getLegalAiState, legalAiAvailability, publishLegalAiSession, retryLegalAiTurn, saveLegalAiSettings, startLegalAiSession, } from "./server/ai.js";
import { configureTermosServer, getCurrentLegal, getLegalOverview, getLegalVersion, publishLegalVersion } from "./server/versions.js";
/**
 * Servidor dos Termos e privacidade: publicação de versões imutáveis (400 com textos iguais aos da vigente; 409 quando
 * outra publicação ganhou a corrida), leitura da vigente e do histórico, o aceite do usuário e o Redator de termos
 * (MON-13: entrevista, proposta, publicar/descartar). O app injeta o armazenamento (`store`), os nomes de quem
 * publicou, o que fazer depois de publicar e, opcionalmente, o agente (`ai`).
 */
export * from "./server/versions.js";
export { adjustLegalAiProposal, answerLegalAiPendencies, answerLegalAiQuestion, cancelLegalAiTurn, discardLegalAiSession, dontKnowPendencies, getLegalAiSessionForApproval, getLegalAiState, legalAiAvailability, legalAiTurnRunning, normalizeLegalAiQuestion, openLegalAiExternalSession, ownLegalAiSession, proposeLegalAiExternally, publishLegalAiSession, reconcileLegalAiSessions, retryLegalAiTurn, saveLegalAiSettings, startLegalAiSession, termosAiAgentChecks, termosAiCoreSettings, toLegalAiSessionDto, validateLegalAiAnswer, waitLegalAiIdle, } from "./server/ai.js";
export { legalAiGuardFilter, mongooseLegalAiStore } from "./server/ai-store.js";
export const testTermos = async ({ emit }) => {
    const vigente = await getCurrentLegal();
    emit(vigente ? "success" : "warn", vigente ? `Versão vigente: ${vigente.versao}` : "Nenhuma versão publicada: o cadastro de novos usuários fica fechado");
    return vigente ? "Termos publicados" : "Termos não publicados";
};
async function jsonBody(request) {
    return request.json().catch(() => {
        throw new DomainError(400, "Corpo da requisição inválido", "VALIDATION_ERROR");
    });
}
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
/**
 * Rotas do Redator de termos (`/api/integrations/termos/ia…`). GET exige ver a integração; as demais, editar
 * (permissão padrão da central). A conversa é só de quem a começou (404 para os demais).
 */
export const TERMOS_AI_ROUTES = [
    route("GET", "termos/ia", async ({ actor }) => okResponse(await getLegalAiState(actor))),
    route("POST", "termos/ia/sessoes", async ({ request, actor }) => {
        const body = await parseBody(request, legalAiStartSchema);
        if (!body.ok)
            return body.response;
        return okResponse(await startLegalAiSession(actor, body.data), { status: 201 });
    }),
    route("POST", "termos/ia/sessoes/:id/respostas", async ({ request, params, actor }) => okResponse(await answerLegalAiQuestion(actor, params.id ?? "", await jsonBody(request)))),
    route("POST", "termos/ia/sessoes/:id/pendencias", async ({ request, params, actor }) => okResponse(await answerLegalAiPendencies(actor, params.id ?? "", await jsonBody(request)))),
    route("POST", "termos/ia/sessoes/:id/ajuste", async ({ request, params, actor }) => {
        const body = await parseBody(request, legalAiAdjustSchema);
        if (!body.ok)
            return body.response;
        return okResponse(await adjustLegalAiProposal(actor, params.id ?? "", body.data));
    }),
    route("POST", "termos/ia/sessoes/:id/cancelar", async ({ params, actor }) => okResponse(await cancelLegalAiTurn(actor, params.id ?? ""))),
    route("POST", "termos/ia/sessoes/:id/tentar-de-novo", async ({ params, actor }) => okResponse(await retryLegalAiTurn(actor, params.id ?? ""))),
    route("POST", "termos/ia/sessoes/:id/publicar", async ({ request, params, actor }) => {
        const body = await parseBody(request, legalAiPublishSchema);
        if (!body.ok)
            return body.response;
        return okResponse(await publishLegalAiSession(actor, params.id ?? "", body.data, "tela"), { status: 201 });
    }),
    route("POST", "termos/ia/sessoes/:id/descartar", async ({ params, actor }) => okResponse(await discardLegalAiSession(actor, params.id ?? "", "tela"))),
];
/**
 * Rotas da configuração do Redator de termos (`/api/integrations/termos-agentes/redator`), para o app pendurar no hub
 * "Agentes" (`aiServerAdapters({ hub: { routes } })`): ver com a permissão de ver, gravar com a de editar o hub.
 */
export function termosAiSettingsRoutes() {
    return [
        route("GET", "termos-agentes/redator", async () => okResponse(await legalAiAvailability())),
        route("PUT", "termos-agentes/redator", async ({ request, actor }) => okResponse(await saveLegalAiSettings(await request.json().catch(() => null), actor))),
    ];
}
export function termosServer(extension) {
    const { store, publisherNames, onPublished, auditEntity, acceptAuditEntity, ai, ...rest } = extension;
    configureTermosServer({ store, publisherNames, onPublished, auditEntity, acceptAuditEntity, ai });
    return defineIntegrationServer({ id: TERMOS_INTEGRATION_ID, tester: testTermos, ...rest, routes: [...TERMOS_ROUTES, ...(ai ? TERMOS_AI_ROUTES : []), ...(rest.routes ?? [])] });
}
