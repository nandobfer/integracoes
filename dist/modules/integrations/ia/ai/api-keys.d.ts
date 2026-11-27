import { IntegrationId } from '../../../core/definition.js';
import { AiProviderError } from './errors.js';
import { KeyFailure } from './key-rotation.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/**
 * Chaves de API dos provedores de IA (SOMENTE servidor, OPE-155/OPE-179). Os clientes usam o segredo na
 * chamada e o `id` para atribuir o consumo à chave (`apiKeyId` dos logs de uso). Com várias chaves em
 * uso, cada geração (ou chamada avulsa) começa na próxima chave do rodízio e, se a chave falhar
 * (401/402/403/429), tenta a seguinte antes de devolver o erro.
 */
interface AiProviderKey {
    id: string;
    name: string;
    apiKey: string;
}
/** Chave principal (Engramind, teste do provedor e "Todas" da assinatura do Go); `null` sem principal. */
declare function getPrimaryAiProviderKey(integrationId: IntegrationId): Promise<AiProviderKey | null>;
/** Uma chave do chaveiro pelo id (em uso ou não), decifrada só no servidor; `null` se não existe ou não decifra. */
declare function getAiProviderKeyById(integrationId: IntegrationId, keyId: string): Promise<AiProviderKey | null>;
/** Chaves em uso (rodízio), decifradas; a que não decifra fica de fora (com log, sem o segredo). */
declare function getAiProviderKeyPool(integrationId: IntegrationId): Promise<AiProviderKey[]>;
/** Ordem desta geração/chamada: começa na próxima chave do rodízio e avança o cursor. */
declare function nextKeyOrder<T>(integrationId: string, pool: readonly T[]): T[];
/** Só para testes: zera o rodízio. */
declare function resetAiKeyRotation(): void;
/** Ordem das chaves em uso desta geração/chamada, ou erro acionável em pt-BR (sem chave = não configurado). */
declare function requireAiProviderKeyOrder(integrationId: IntegrationId, providerName: string): Promise<AiProviderKey[]>;
/** Todas as chaves tentadas falharam; `lastKeyId` é a última tentada (atribuição do registro de uso). */
declare class AiKeysExhaustedError extends AiProviderError {
    readonly failures: KeyFailure[];
    readonly lastKeyId: string;
    constructor(message: string, failures: KeyFailure[], lastKeyId: string);
}
/**
 * Chamada direta (listar modelos, JEV, catálogo do Go) com troca de chave em falha. `keys` fixa as
 * chaves (ex.: conferir uma chave só no teste); sem ele, usa a próxima ordem do rodízio.
 */
declare function fetchWithKeyFailover(integrationId: IntegrationId, label: string, call: (key: AiProviderKey) => Promise<Response>, options?: {
    keys?: readonly AiProviderKey[];
}): Promise<{
    response: Response;
    key: AiProviderKey;
}>;
interface KeyFailoverFetch {
    /** `fetch` para a SDK da AI SDK. */
    fetch: typeof fetch;
    /** Segredo com que a SDK é criada (a primeira chave da ordem); o `fetch` troca pelo da tentativa. */
    initialApiKey: string;
    /** Chave atual da geração: a que respondeu por último (o consumo é atribuído a ela). */
    current: () => AiProviderKey;
}
/**
 * `fetch` das SDKs com rodízio e troca de chave: a SDK põe o segredo inicial no cabeçalho dela
 * (`Authorization: Bearer`, `x-api-key`, `x-goog-api-key`) e cada tentativa troca esse segredo, em
 * todos os cabeçalhos, pelo da chave da vez (`applyKey` acrescenta cabeçalhos próprios, como o Go). A
 * chave que respondeu fica fixa para os próximos passos do turno.
 */
declare function createKeyFailoverFetch(options: {
    order: readonly AiProviderKey[];
    label: string;
    baseFetch?: typeof fetch;
    applyKey?: (headers: Headers, key: AiProviderKey) => void;
}): KeyFailoverFetch;

export { AiKeysExhaustedError, type AiProviderKey, type KeyFailoverFetch, createKeyFailoverFetch, fetchWithKeyFailover, getAiProviderKeyById, getAiProviderKeyPool, getPrimaryAiProviderKey, nextKeyOrder, requireAiProviderKeyOrder, resetAiKeyRotation };
