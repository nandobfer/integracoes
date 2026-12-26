import { persistence } from "./persistence"
import { hasRuntime, runtime } from "./runtime"
import type { StoredIntegration } from "./store-types"

/**
 * Leitura das configurações gravadas, com cache por processo. Quem salva invalida o cache da própria
 * instância na hora; as demais convergem dentro de `INTEGRATION_CACHE_TTL_MS`.
 */

export const INTEGRATION_CACHE_TTL_MS = 30_000

let cache: { at: number; docs: Map<string, StoredIntegration> } | null = null
let inflight: Promise<Map<string, StoredIntegration>> | null = null

async function fetchAll(): Promise<Map<string, StoredIntegration>> {
    const docs = await (await persistence()).configs.list()
    return new Map(docs.map((doc) => [doc.integrationId, doc]))
}

export async function loadStoredIntegrations(): Promise<Map<string, StoredIntegration>> {
    // Durante o `next build` não há banco: o layout raiz e afins usam o ambiente.
    if (process.env.NEXT_PHASE === "phase-production-build") return new Map()
    const ttl = hasRuntime() ? (runtime().configCacheTtlMs ?? INTEGRATION_CACHE_TTL_MS) : INTEGRATION_CACHE_TTL_MS
    if (cache && Date.now() - cache.at < ttl) return cache.docs
    if (!inflight) {
        const reading = fetchAll()
            .then((docs) => {
                // Invalidada no meio, a leitura pode ser anterior à gravação: não entra no cache.
                if (inflight === reading) cache = { at: Date.now(), docs }
                return docs
            })
            .finally(() => {
                if (inflight === reading) inflight = null
            })
        inflight = reading
    }
    return inflight
}

export async function loadStoredIntegration(id: string): Promise<StoredIntegration | null> {
    const docs = await loadStoredIntegrations()
    return docs.get(id) ?? null
}

export type { StoredApiKey, StoredIntegration } from "./store-types"

export function invalidateStoredIntegrations(): void {
    cache = null
    inflight = null
}
