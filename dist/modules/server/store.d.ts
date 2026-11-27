import type { StoredIntegration } from "./store-types";
/**
 * Leitura das configurações gravadas, com cache por processo. Quem salva invalida o cache da própria
 * instância na hora; as demais convergem dentro de `INTEGRATION_CACHE_TTL_MS`.
 */
export declare const INTEGRATION_CACHE_TTL_MS = 30000;
export declare function loadStoredIntegrations(): Promise<Map<string, StoredIntegration>>;
export declare function loadStoredIntegration(id: string): Promise<StoredIntegration | null>;
export type { StoredApiKey, StoredIntegration } from "./store-types";
export declare function invalidateStoredIntegrations(): void;
