import { IntegrationEnvironment, PublicFieldValue } from '../core/fields.js';
import { EncryptedSecret } from './secret-box.js';
import '../core/crons.js';
import '../core/schedule.js';

/** Uma chave de API nomeada do chaveiro de uma integração. O segredo fica cifrado e nunca sai do servidor. */
interface StoredApiKey {
    id: string;
    name: string;
    secret: EncryptedSecret;
    createdAt: Date;
    updatedAt: Date;
    createdBy?: string;
    /** Plano de cobrança da chave (ausente = pago por uso). */
    billing?: unknown;
}
interface StoredIntegration {
    integrationId: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl?: string | null;
    publicValues: Record<string, PublicFieldValue>;
    secretValues: Record<string, EncryptedSecret | null>;
    /** Chaveiro de chaves de API nomeadas. Ausente nas integrações sem chaveiro. */
    apiKeys?: StoredApiKey[];
    /** Chave principal do chaveiro; `null`/ausente = nenhuma (integração não configurada). */
    activeApiKeyId?: string | null;
    /** Chaves em uso no rodízio, com a principal; ausente = só a principal. Leia por `selectedApiKeysOf`. */
    selectedApiKeyIds?: string[];
    updatedAt?: Date;
    updatedBy?: string;
}

export type { StoredApiKey, StoredIntegration };
