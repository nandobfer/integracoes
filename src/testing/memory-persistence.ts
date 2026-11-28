import { LEGACY_DOC_DEFAULTS } from "../core/fields"
import type { IntegrationsPersistence, StoredCronJobState, StoredIntegrationStatus, StoredLogLine } from "../server/persistence"
import type { StoredApiKey, StoredIntegration } from "../server/store-types"

/**
 * Persistência em memória (testes e protótipos): mesma semântica do adaptador Mongoose, sem banco. Cada chamada
 * de `memoryPersistence()` tem o próprio estado; `state` expõe os dados para as conferências do teste.
 */

export interface MemoryPersistenceState {
    configs: Map<string, StoredIntegration>
    statuses: Map<string, StoredIntegrationStatus>
    logs: StoredLogLine[]
    cronStates: Map<string, StoredCronJobState>
    activeApiTokens: number
}

export type MemoryPersistence = IntegrationsPersistence & { state: MemoryPersistenceState }

const clone = <T>(value: T): T => structuredClone(value)

/** Atribui um valor por caminho com pontos (`publicValues.host`). */
function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split(".")
    let node = target
    for (const key of keys.slice(0, -1)) {
        if (typeof node[key] !== "object" || node[key] === null) node[key] = {}
        node = node[key] as Record<string, unknown>
    }
    node[keys[keys.length - 1]!] = value
}

export function memoryPersistence(initial: { configs?: Record<string, Partial<StoredIntegration>>; activeApiTokens?: number } = {}): MemoryPersistence {
    const state: MemoryPersistenceState = {
        configs: new Map(Object.entries(initial.configs ?? {}).map(([id, value]) => [id, { integrationId: id, publicValues: {}, secretValues: {}, ...value } as StoredIntegration])),
        statuses: new Map(),
        logs: [],
        cronStates: new Map(),
        activeApiTokens: initial.activeApiTokens ?? 0,
    }
    const touch = (doc: StoredIntegration, actorId: string) => {
        doc.updatedAt = new Date()
        doc.updatedBy = actorId
    }
    const withKey = (integrationId: string, keyId: string): { doc: StoredIntegration; key: StoredApiKey } | null => {
        const doc = state.configs.get(integrationId)
        const key = doc?.apiKeys?.find((item) => item.id === keyId)
        return doc && key ? { doc, key } : null
    }
    const addSelected = (doc: StoredIntegration, ids: string[]) => {
        doc.selectedApiKeyIds = [...new Set([...(doc.selectedApiKeyIds ?? []), ...ids])]
    }

    return {
        state,
        configs: {
            async list() {
                return [...state.configs.values()].map(clone)
            },
            async exists(integrationId) {
                return state.configs.has(integrationId)
            },
            async create(integrationId, actorId) {
                if (state.configs.has(integrationId)) return
                const doc = { integrationId, ...LEGACY_DOC_DEFAULTS, publicValues: {}, secretValues: {} } as StoredIntegration
                touch(doc, actorId)
                state.configs.set(integrationId, doc)
            },
            async set(integrationId, values, actorId) {
                const doc = state.configs.get(integrationId)
                if (!doc) return
                for (const [path, value] of Object.entries(values)) setPath(doc as unknown as Record<string, unknown>, path, clone(value))
                touch(doc, actorId)
            },
            async remove(integrationId) {
                state.configs.delete(integrationId)
            },
        },
        keyRing: {
            async get(integrationId) {
                const doc = state.configs.get(integrationId)
                return doc ? clone({ apiKeys: doc.apiKeys, activeApiKeyId: doc.activeApiKeyId, selectedApiKeyIds: doc.selectedApiKeyIds }) : null
            },
            async add(integrationId, key, { primary }, actorId) {
                const doc = state.configs.get(integrationId)
                if (!doc) return
                doc.apiKeys = [...(doc.apiKeys ?? []), clone(key)]
                if (primary) {
                    doc.activeApiKeyId = key.id
                    doc.selectedApiKeyIds = [key.id]
                }
                touch(doc, actorId)
            },
            async updateKey(integrationId, keyId, patch, actorId) {
                const found = withKey(integrationId, keyId)
                if (!found) return false
                Object.assign(found.key, clone(patch))
                touch(found.doc, actorId)
                return true
            },
            async becomeSolePrimary(integrationId, keyId, expectedPrimaryId, actorId) {
                const found = withKey(integrationId, keyId)
                if (!found || (found.doc.activeApiKeyId ?? null) !== expectedPrimaryId) return false
                found.doc.activeApiKeyId = keyId
                found.doc.selectedApiKeyIds = [keyId]
                touch(found.doc, actorId)
                return true
            },
            async select(integrationId, keyId, primaryId, actorId) {
                const found = withKey(integrationId, keyId)
                if (!found) return false
                addSelected(found.doc, primaryId && primaryId !== keyId ? [primaryId, keyId] : [keyId])
                touch(found.doc, actorId)
                return true
            },
            async unselect(integrationId, keyId, actorId) {
                const found = withKey(integrationId, keyId)
                if (!found || found.doc.activeApiKeyId === keyId) return false
                found.doc.selectedApiKeyIds = (found.doc.selectedApiKeyIds ?? []).filter((id) => id !== keyId)
                touch(found.doc, actorId)
                return true
            },
            async makePrimary(integrationId, keyId, previousPrimaryId, actorId) {
                const found = withKey(integrationId, keyId)
                if (!found) return false
                found.doc.activeApiKeyId = keyId
                addSelected(found.doc, previousPrimaryId && previousPrimaryId !== keyId ? [previousPrimaryId, keyId] : [keyId])
                touch(found.doc, actorId)
                return true
            },
            async remove(integrationId, keyId, { wasPrimary }, actorId) {
                const doc = state.configs.get(integrationId)
                if (!doc) return
                doc.apiKeys = (doc.apiKeys ?? []).filter((item) => item.id !== keyId)
                doc.selectedApiKeyIds = (doc.selectedApiKeyIds ?? []).filter((id) => id !== keyId)
                if (wasPrimary) doc.activeApiKeyId = null
                touch(doc, actorId)
            },
        },
        statuses: {
            async list(integrationIds) {
                return integrationIds.flatMap((id) => (state.statuses.has(id) ? [clone(state.statuses.get(id)!)] : []))
            },
            async get(integrationId) {
                const status = state.statuses.get(integrationId)
                return status ? clone(status) : null
            },
            async markRunning(integrationId, source, at) {
                const current = state.statuses.get(integrationId)
                state.statuses.set(integrationId, { ...(current ?? { integrationId, source }), runningSince: at })
            },
            async save(integrationId, status) {
                state.statuses.set(integrationId, { ...state.statuses.get(integrationId), integrationId, ...clone(status), runningSince: null })
            },
        },
        logs: {
            async append(line) {
                state.logs.push(clone(line))
            },
            async list(integrationId, { after, scope, limit }) {
                const matches = state.logs.filter(
                    (line) =>
                        line.integrationId === integrationId &&
                        (!after || line.ts.getTime() > after.getTime()) &&
                        (!scope || (line.data as { scope?: unknown } | undefined)?.scope === scope),
                )
                return matches.sort((a, b) => a.ts.getTime() - b.ts.getTime()).slice(-limit).map(clone)
            },
        },
        cronStates: {
            async list() {
                return [...state.cronStates.values()].map(clone)
            },
            async ensure(jobId, initial) {
                if (!state.cronStates.has(jobId)) state.cronStates.set(jobId, { jobId, lockedUntil: null, lockedBy: null, ...clone(initial) })
            },
            async reschedule(jobId, next, { onlyIfSignatureChanged, upsert }) {
                const current = state.cronStates.get(jobId)
                if (!current) {
                    if (!upsert) return false
                    state.cronStates.set(jobId, { jobId, lockedUntil: null, lockedBy: null, ...clone(next) })
                    return true
                }
                if (onlyIfSignatureChanged && current.scheduleSignature === next.scheduleSignature) return false
                Object.assign(current, clone(next))
                return true
            },
            async claim(jobId, { now, lockedUntil, lockedBy, due, nextRunAt }) {
                const current = state.cronStates.get(jobId)
                if (!current) return false
                if (due && (!current.nextRunAt || current.nextRunAt.getTime() > now.getTime())) return false
                if (current.lockedUntil && current.lockedUntil.getTime() > now.getTime()) return false
                Object.assign(current, { lockedUntil, lockedBy, lastRunAt: now, ...(nextRunAt ? { nextRunAt } : {}) })
                return true
            },
            async defer(jobId, { now, nextRunAt }) {
                const current = state.cronStates.get(jobId)
                if (!current?.nextRunAt || current.nextRunAt.getTime() > now.getTime()) return false
                if (current.lockedUntil && current.lockedUntil.getTime() > now.getTime()) return false
                current.nextRunAt = nextRunAt
                return true
            },
            async finish(jobId, lockedBy, result) {
                const current = state.cronStates.get(jobId)
                if (!current || current.lockedBy !== lockedBy) return
                Object.assign(current, { lockedUntil: null, lockedBy: null, ...result })
            },
        },
        apiTokens: {
            async countActive() {
                return state.activeApiTokens
            },
        },
    }
}
