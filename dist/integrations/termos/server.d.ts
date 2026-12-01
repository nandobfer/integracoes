import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import type { IntegrationTester } from "../../server/tester";
import { type TermosServerOptions } from "./server/versions";
/**
 * Servidor dos Termos e privacidade: publicação de versões imutáveis (400 com textos iguais aos da vigente; 409 quando
 * outra publicação ganhou a corrida), leitura da vigente e do histórico, o aceite do usuário e o Redator de termos
 * (MON-13: entrevista, proposta, publicar/descartar). O app injeta o armazenamento (`store`), os nomes de quem
 * publicou, o que fazer depois de publicar e, opcionalmente, o agente (`ai`).
 */
export * from "./server/versions";
export { adjustLegalAiProposal, answerLegalAiPendencies, answerLegalAiQuestion, cancelLegalAiTurn, discardLegalAiSession, dontKnowPendencies, getLegalAiSessionForApproval, getLegalAiState, legalAiAvailability, legalAiTurnRunning, normalizeLegalAiQuestion, openLegalAiExternalSession, ownLegalAiSession, proposeLegalAiExternally, publishLegalAiSession, reconcileLegalAiSessions, retryLegalAiTurn, saveLegalAiSettings, startLegalAiSession, termosAiAgentChecks, termosAiCoreSettings, toLegalAiSessionDto, validateLegalAiAnswer, waitLegalAiIdle, type LegalAiGenerate, type LegalAiGenerateInput, type LegalAiOptions, type LegalAiStore, type LegalAiUpdateGuard, type StoredLegalAiMessage, type StoredLegalAiProposal, type StoredLegalAiSession, } from "./server/ai";
export { legalAiGuardFilter, mongooseLegalAiStore } from "./server/ai-store";
export declare const testTermos: IntegrationTester;
export declare const TERMOS_ROUTES: readonly IntegrationRoute[];
/**
 * Rotas do Redator de termos (`/api/integrations/termos/ia…`). GET exige ver a integração; as demais, editar
 * (permissão padrão da central). A conversa é só de quem a começou (404 para os demais).
 */
export declare const TERMOS_AI_ROUTES: readonly IntegrationRoute[];
/**
 * Rotas da configuração do Redator de termos (`/api/integrations/termos-agentes/redator`), para o app pendurar no hub
 * "Agentes" (`aiServerAdapters({ hub: { routes } })`): ver com a permissão de ver, gravar com a de editar o hub.
 */
export declare function termosAiSettingsRoutes(): IntegrationRoute[];
export declare function termosServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & TermosServerOptions): IntegrationServerAdapter;
