import { StoredIntegration } from './store-types.js';
export { StoredApiKey } from './store-types.js';
import '../core/fields.js';
import '../core/crons.js';
import '../core/schedule.js';
import './secret-box.js';

/**
 * Leitura das configurações gravadas, com cache por processo. Quem salva invalida o cache da própria
 * instância na hora; as demais convergem dentro de `INTEGRATION_CACHE_TTL_MS`.
 */
declare const INTEGRATION_CACHE_TTL_MS = 30000;
declare function loadStoredIntegrations(): Promise<Map<string, StoredIntegration>>;
declare function loadStoredIntegration(id: string): Promise<StoredIntegration | null>;

declare function invalidateStoredIntegrations(): void;

export { INTEGRATION_CACHE_TTL_MS, StoredIntegration, invalidateStoredIntegrations, loadStoredIntegration, loadStoredIntegrations };
