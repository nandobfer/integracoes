import { IntegrationDefinition } from '../modules/core/definition.js';
import '../modules/core/crons.js';
import '../modules/core/schedule.js';
import '../modules/core/fields.js';

/**
 * Integração API interna: documentação (OpenAPI servida pelo próprio app) e tokens de sistema dos
 * endpoints públicos. O caminho da especificação é do app; os tokens e o catálogo de escopos são
 * extensões do app (rotas e cards declarados no registro).
 */
declare const INTERNAL_API_ID = "internal_api";
/** Evento de tela ao gerar, editar escopos ou revogar um token (`{ id }`). */
declare const API_TOKENS_UPDATED_EVENT = "api-tokens-updated";
declare function internalApiIntegration(options: {
    specPath: string;
} & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { API_TOKENS_UPDATED_EVENT, INTERNAL_API_ID, internalApiIntegration };
