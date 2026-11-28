import { LEGACY_DOC_DEFAULTS } from "../core/fields"
import type { IntegrationsPersistence, StoredCronJobState, StoredIntegrationStatus, StoredKeyRing, StoredLogLine } from "../server/persistence"
import { runtime } from "../server/runtime"
import type { StoredIntegration } from "../server/store-types"
import { createAuditContext } from "./audit-fields"
import * as coreModels from "./core-models"

/**
 * Adaptador Mongoose da persistência (padrão da central): as coleções e formas de sempre, com o
 * `_auditContext` em toda gravação de configuração (o plugin de auditoria do app lê o ator dali).
 */
export function mongoosePersistence(): IntegrationsPersistence {
    const models = async () => {
        await runtime().connect()
        return coreModels
    }
    const ring = (integrationId: string, keyId?: string) => ({ integrationId, ...(keyId ? { "apiKeys.id": keyId } : {}) })
    const audit = (actorId: string) => ({ _auditContext: { userId: actorId } })

    return {
        configs: {
            async list() {
                const { Integration } = await models()
                return (await Integration.find({}).lean()) as unknown as StoredIntegration[]
            },
            async exists(integrationId) {
                const { Integration } = await models()
                return Boolean(await Integration.exists({ integrationId }))
            },
            async create(integrationId, actorId) {
                const { Integration } = await models()
                const doc = new Integration({ integrationId, ...LEGACY_DOC_DEFAULTS, publicValues: {}, secretValues: {} })
                doc.set("_auditContext", createAuditContext(actorId))
                await doc.save()
            },
            async set(integrationId, values, actorId) {
                const { Integration } = await models()
                await Integration.updateOne({ integrationId }, { $set: values, ...audit(actorId) })
            },
            async remove(integrationId) {
                const { Integration } = await models()
                await Integration.deleteOne({ integrationId })
            },
        },
        keyRing: {
            async get(integrationId) {
                const { Integration } = await models()
                return (await Integration.findOne({ integrationId }).select({ apiKeys: 1, activeApiKeyId: 1, selectedApiKeyIds: 1 }).lean()) as StoredKeyRing | null
            },
            async add(integrationId, key, { primary }, actorId) {
                const { Integration } = await models()
                await Integration.updateOne(ring(integrationId), { $push: { apiKeys: key }, ...(primary ? { $set: { activeApiKeyId: key.id, selectedApiKeyIds: [key.id] } } : {}), ...audit(actorId) })
            },
            async updateKey(integrationId, keyId, patch, actorId) {
                const { Integration } = await models()
                const $set = Object.fromEntries(Object.entries(patch).map(([field, value]) => [`apiKeys.$.${field}`, value]))
                const result = await Integration.updateOne(ring(integrationId, keyId), { $set, ...audit(actorId) })
                return result.matchedCount > 0
            },
            async becomeSolePrimary(integrationId, keyId, expectedPrimaryId, actorId) {
                const { Integration } = await models()
                const result = await Integration.updateOne({ ...ring(integrationId, keyId), activeApiKeyId: expectedPrimaryId }, { $set: { activeApiKeyId: keyId, selectedApiKeyIds: [keyId] }, ...audit(actorId) })
                return result.matchedCount > 0
            },
            async select(integrationId, keyId, primaryId, actorId) {
                const { Integration } = await models()
                const ids = primaryId && primaryId !== keyId ? [primaryId, keyId] : [keyId]
                const result = await Integration.updateOne(ring(integrationId, keyId), { $addToSet: { selectedApiKeyIds: { $each: ids } }, ...audit(actorId) })
                return result.matchedCount > 0
            },
            async unselect(integrationId, keyId, actorId) {
                const { Integration } = await models()
                const result = await Integration.updateOne({ ...ring(integrationId, keyId), activeApiKeyId: { $ne: keyId } }, { $pull: { selectedApiKeyIds: keyId }, ...audit(actorId) })
                return result.matchedCount > 0
            },
            async makePrimary(integrationId, keyId, previousPrimaryId, actorId) {
                const { Integration } = await models()
                const ids = previousPrimaryId && previousPrimaryId !== keyId ? [previousPrimaryId, keyId] : [keyId]
                const result = await Integration.updateOne(ring(integrationId, keyId), { $set: { activeApiKeyId: keyId }, $addToSet: { selectedApiKeyIds: { $each: ids } }, ...audit(actorId) })
                return result.matchedCount > 0
            },
            async remove(integrationId, keyId, { wasPrimary }, actorId) {
                const { Integration } = await models()
                await Integration.updateOne(ring(integrationId), { $pull: { apiKeys: { id: keyId }, selectedApiKeyIds: keyId }, ...(wasPrimary ? { $set: { activeApiKeyId: null } } : {}), ...audit(actorId) })
            },
        },
        statuses: {
            async list(integrationIds) {
                const { IntegrationStatus } = await models()
                return (await IntegrationStatus.find({ integrationId: { $in: [...integrationIds] } }).lean()) as unknown as StoredIntegrationStatus[]
            },
            async get(integrationId) {
                const { IntegrationStatus } = await models()
                return (await IntegrationStatus.findOne({ integrationId }).lean()) as unknown as StoredIntegrationStatus | null
            },
            async markRunning(integrationId, source, at) {
                const { IntegrationStatus } = await models()
                await IntegrationStatus.updateOne({ integrationId }, { $set: { runningSince: at }, $setOnInsert: { source } }, { upsert: true })
            },
            async save(integrationId, status) {
                const { IntegrationStatus } = await models()
                await IntegrationStatus.updateOne({ integrationId }, { $set: { ...status, runningSince: null } }, { upsert: true })
            },
        },
        logs: {
            async append(line) {
                const { IntegrationLog } = await models()
                await IntegrationLog.create(line)
            },
            async list(integrationId, { after, scope, limit }) {
                const { IntegrationLog } = await models()
                const query: Record<string, unknown> = { integrationId }
                if (after) query.ts = { $gt: after }
                if (scope) query["data.scope"] = scope
                const docs = (await IntegrationLog.find(query).sort({ ts: -1 }).limit(limit).lean()) as unknown as StoredLogLine[]
                return docs.reverse()
            },
        },
        cronStates: {
            async list() {
                const { CronJobState } = await models()
                return (await CronJobState.find({}).lean()) as unknown as StoredCronJobState[]
            },
            async ensure(jobId, initial) {
                const { CronJobState } = await models()
                try {
                    // `jobId` entra no documento criado pela igualdade do filtro.
                    await CronJobState.updateOne({ jobId }, { $setOnInsert: initial }, { upsert: true })
                } catch (error) {
                    // Corrida entre instâncias no upsert (índice único de `jobId`): outra já criou.
                    if ((error as { code?: number }).code !== 11000) throw error
                }
            },
            async reschedule(jobId, next, { onlyIfSignatureChanged, upsert }) {
                const { CronJobState } = await models()
                const filter = onlyIfSignatureChanged ? { jobId, scheduleSignature: { $ne: next.scheduleSignature } } : { jobId }
                try {
                    const result = await CronJobState.updateOne(filter, { $set: next }, { upsert })
                    return result.modifiedCount > 0 || (result.upsertedCount ?? 0) > 0
                } catch (error) {
                    if ((error as { code?: number }).code !== 11000) throw error
                    return false
                }
            },
            async claim(jobId, { now, lockedUntil, lockedBy, due, nextRunAt }) {
                const { CronJobState } = await models()
                const claimed = await CronJobState.findOneAndUpdate(
                    { jobId, ...(due ? { nextRunAt: { $lte: now } } : {}), $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
                    { $set: { lockedUntil, lockedBy, lastRunAt: now, ...(nextRunAt ? { nextRunAt } : {}) } },
                    { new: true },
                )
                return claimed !== null
            },
            async defer(jobId, { now, nextRunAt }) {
                const { CronJobState } = await models()
                const result = await CronJobState.updateOne(
                    { jobId, nextRunAt: { $lte: now }, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
                    { $set: { nextRunAt } },
                )
                return result.modifiedCount > 0
            },
            async finish(jobId, lockedBy, result) {
                const { CronJobState } = await models()
                await CronJobState.updateOne({ jobId, lockedBy }, { $set: { lockedUntil: null, lockedBy: null, ...result } })
            },
        },
        apiTokens: {
            async countActive() {
                const { ApiToken } = await models()
                return ApiToken.countDocuments({ revogadoEm: null })
            },
        },
    }
}
