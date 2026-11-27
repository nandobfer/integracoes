import { coreModels } from "./core-models"
import { runtime } from "./runtime"
import type { StoredIntegration } from "./store-types"

/**
 * Leitura das configurações gravadas, com cache por processo. Quem salva invalida o cache da própria
 * instância na hora; as demais convergem dentro de `INTEGRATION_CACHE_TTL_MS`.
 */

export const INTEGRATION_CACHE_TTL_MS = 30_000

let cache: { at: number; docs: Map<string, StoredIntegration> } | null = null
let inflight: Promise<Map<string, StoredIntegration>> | null = null

async function fetchAll(): Promise<Map<string, StoredIntegration>> {
    const deps = runtime()
    if (deps.loadConfigs) return deps.loadConfigs()
    await deps.connect()
    const { Integration } = await coreModels()
    const docs = (await Integration.find({}).lean()) as unknown as StoredIntegration[]
    return new Map(docs.map((doc) => [doc.integrationId, doc]))
}

export async function loadStoredIntegrations(): Promise<Map<string, StoredIntegration>> {
    // Durante o `next build` não há banco: o layout raiz e afins usam o ambiente.
    if (process.env.NEXT_PHASE === "phase-production-build") return new Map()
    if (cache && Date.now() - cache.at < INTEGRATION_CACHE_TTL_MS) return cache.docs
    if (!inflight) {
        inflight = fetchAll()
            .then((docs) => {
                cache = { at: Date.now(), docs }
                return docs
            })
            .finally(() => {
                inflight = null
            })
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
}
