import { AiApiKeyProviderId, AiApiKeyDto } from '../api-keys.js';
import 'zod';
import '../../../ai/providers.js';
import '../../../../../core/definition.js';
import '../../../../../core/crons.js';
import '../../../../../core/schedule.js';
import '../../../../../core/fields.js';
import '../../ai-billing/schemas.js';

declare const AI_API_KEY_AUDIT_ENTITY = "ChaveApiIA";
/** Provedor da rota com chaveiro; os demais (OpenCode, desconhecidos) respondem 404. */
declare function keyRingProvider(provider: string): AiApiKeyProviderId;
/** Chaves do provedor (a principal primeiro, depois as em uso, as demais da mais nova para a mais antiga). Nunca devolve o segredo. */
declare function listAiApiKeys(provider: AiApiKeyProviderId): Promise<AiApiKeyDto[]>;
/**
 * Plano de cobrança da chave (OPE-203): Pago por uso, Assinatura ou Créditos. Só grava o plano (o custo efetivo é
 * derivado na leitura, então muda na hora; o custo de tabela gravado nos passos não muda). Auditado, com o evento
 * `ai-provider-keys-updated`.
 */
declare function updateAiKeyBilling(provider: AiApiKeyProviderId, keyId: string, raw: unknown, actorId: string): Promise<AiApiKeyDto[]>;
/** Nova chave. A primeira do provedor (ou sem principal válida) já entra como principal e em uso; as demais, fora de uso. */
declare function createAiApiKey(provider: AiApiKeyProviderId, raw: unknown, actorId: string): Promise<AiApiKeyDto[]>;
/** Renomear e/ou substituir o segredo (mantém o id: o consumo continua agrupado na chave). */
declare function updateAiApiKey(provider: AiApiKeyProviderId, keyId: string, raw: unknown, actorId: string): Promise<AiApiKeyDto[]>;
/**
 * Põe ou tira a chave do rodízio. Sem principal, a chave posta em uso vira a principal. A principal não
 * sai de uso (409 `AI_API_KEY_PRIMARY`): o provedor configurado nunca fica sem chave em uso. A gravação é
 * atômica (`$addToSet`/`$pull`): cliques seguidos em chaves diferentes não se sobrescrevem.
 */
declare function setAiApiKeySelected(provider: AiApiKeyProviderId, keyId: string, raw: unknown, actorId: string): Promise<AiApiKeyDto[]>;
/** Torna a chave a principal do provedor (só uma por vez); ela entra em uso se ainda não estava, e a anterior continua em uso. */
declare function makePrimaryAiApiKey(provider: AiApiKeyProviderId, keyId: string, actorId: string): Promise<AiApiKeyDto[]>;
/**
 * Remove a chave (e a tira do rodízio). A principal só sai quando é a ÚNICA do provedor (o provedor fica
 * "Não configurado"); com outras chaves, é preciso tornar outra principal antes.
 */
declare function removeAiApiKey(provider: AiApiKeyProviderId, keyId: string, actorId: string): Promise<AiApiKeyDto[]>;

export { AI_API_KEY_AUDIT_ENTITY, createAiApiKey, keyRingProvider, listAiApiKeys, makePrimaryAiApiKey, removeAiApiKey, setAiApiKeySelected, updateAiApiKey, updateAiKeyBilling };
