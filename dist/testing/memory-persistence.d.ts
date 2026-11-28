import type { IntegrationsPersistence, StoredCronJobState, StoredIntegrationStatus, StoredLogLine } from "../server/persistence";
import type { StoredIntegration } from "../server/store-types";
/**
 * Persistência em memória (testes e protótipos): mesma semântica do adaptador Mongoose, sem banco. Cada chamada
 * de `memoryPersistence()` tem o próprio estado; `state` expõe os dados para as conferências do teste.
 */
export interface MemoryPersistenceState {
    configs: Map<string, StoredIntegration>;
    statuses: Map<string, StoredIntegrationStatus>;
    logs: StoredLogLine[];
    cronStates: Map<string, StoredCronJobState>;
    activeApiTokens: number;
}
export type MemoryPersistence = IntegrationsPersistence & {
    state: MemoryPersistenceState;
};
export declare function memoryPersistence(initial?: {
    configs?: Record<string, Partial<StoredIntegration>>;
    activeApiTokens?: number;
}): MemoryPersistence;
