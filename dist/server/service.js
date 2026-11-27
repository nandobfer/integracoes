import { coreModels } from "./core-models.js";
import { defaultSwaggerUrl, isActivatable } from "../core/definition.js";
import { findMissingConditionalField, isCardManagedField } from "../core/fields.js";
import { scheduleSignature } from "../core/schedule.js";
import { buildResolvedIntegration, getIntegration, isIntegrationConfigured, managedSwaggerUrl } from "./config.js";
import { activeRegistry, requireDefinition, serverAdapterFor } from "./registry-runtime.js";
import { runtime } from "./runtime.js";
import { SecretBoxKeyError } from "./secret-box.js";
import { invalidateStoredIntegrations, loadStoredIntegration } from "./store.js";
import { createAuditContext } from "../mongoose/audit-fields.js";
export const INTEGRATION_AUDIT_ENTITY = "Integracao";
export class IntegrationUpdateError extends Error {
    status;
    constructor(message, status = 400) {
        super(message);
        this.status = status;
        this.name = "IntegrationUpdateError";
    }
}
/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
export const RUNNING_STALE_MS = 75_000; // INTEGRATION_TEST_TIMEOUT_MS (60s) + 15s de folga
export function toHealth(status, now = Date.now()) {
    if (!status)
        return { status: "unknown" };
    const runningSince = status.runningSince ? new Date(status.runningSince).getTime() : null;
    return {
        // Documento criado só pela marcação de início ainda não tem resultado.
        status: status.status ?? "unknown",
        latencyMs: status.latencyMs,
        message: status.message,
        checkedAt: status.checkedAt ? new Date(status.checkedAt).toISOString() : undefined,
        source: status.source,
        checking: runningSince !== null && now - runningSince < RUNNING_STALE_MS,
    };
}
async function models() {
    await runtime().connect();
    return coreModels();
}
export async function listIntegrations() {
    const registry = await activeRegistry();
    const { IntegrationStatus } = await models();
    const defs = registry.all();
    const statuses = (await IntegrationStatus.find({ integrationId: { $in: defs.map((d) => d.id) } }).lean());
    const statusById = new Map(statuses.map((s) => [s.integrationId, s]));
    return Promise.all(defs.map(async (def) => {
        const resolved = await getIntegration(def.id);
        return {
            id: def.id,
            name: def.name,
            description: def.description,
            environment: resolved.environment,
            debugMode: resolved.debugMode,
            health: toHealth(statusById.get(def.id)),
            ...(def.parent ? { parent: def.parent } : {}),
            ...(def.kind ? { kind: def.kind } : {}),
            path: registry.path(def.id),
            configured: isIntegrationConfigured(def, resolved),
        };
    }));
}
export function toCronStateDto(state, now = Date.now()) {
    const iso = (d) => (d ? new Date(d).toISOString() : undefined);
    return {
        jobId: state.jobId,
        nextRunAt: iso(state.nextRunAt),
        lastRunAt: iso(state.lastRunAt),
        lastFinishedAt: iso(state.lastFinishedAt),
        lastStatus: state.lastStatus ?? null,
        lastError: state.lastError ?? null,
        lastDurationMs: state.lastDurationMs ?? null,
        running: Boolean(state.lockedUntil && new Date(state.lockedUntil).getTime() > now),
    };
}
/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
export function jobsToReschedule(previous, next) {
    const before = new Map(previous.map((job) => [job.id, job]));
    return next.filter((job) => {
        if (!job.enabled)
            return false;
        const old = before.get(job.id);
        if (!old || !old.enabled)
            return true;
        return scheduleSignature(old.schedule) !== scheduleSignature(job.schedule);
    });
}
/** A integração tem o campo `cron-jobs` (as rotinas do agendador). */
function hasCronJobs(def) {
    return def.publicFields.some((field) => field.kind === "cron-jobs");
}
export async function getIntegrationDetail(id) {
    const def = await requireDefinition(id);
    const { IntegrationStatus, CronJobState } = await models();
    const stored = await loadStoredIntegration(id);
    const resolved = buildResolvedIntegration(def, stored);
    const status = (await IntegrationStatus.findOne({ integrationId: id }).lean());
    const publicValues = {};
    const values = resolved.values;
    for (const field of def.publicFields) {
        if (isCardManagedField(field))
            continue;
        publicValues[field.key] = values[field.key] ?? null;
    }
    // NUNCA devolve o valor de um segredo — só se está configurado e de onde vem.
    const secrets = {};
    for (const field of def.secretFields) {
        const source = resolved.secretSources[field.key] ?? "none";
        secrets[field.key] = { configured: source !== "none", source, unreadable: resolved.secretErrors.includes(field.key) };
    }
    let cronStates;
    if (hasCronJobs(def)) {
        const states = (await CronJobState.find({}).lean());
        cronStates = states.map((state) => toCronStateDto(state));
    }
    return {
        id,
        name: def.name,
        description: def.description,
        definition: def,
        environment: resolved.environment,
        debugMode: resolved.debugMode,
        publicValues,
        secrets,
        encryptionKeyConfigured: runtime().secretBox.isConfigured(),
        stored: resolved.stored,
        updatedAt: stored?.updatedAt ? new Date(stored.updatedAt).toISOString() : undefined,
        updatedBy: stored?.updatedBy,
        health: toHealth(status),
        swaggerUrl: (await managedSwaggerUrl(def)) ?? resolved.swaggerUrl ?? defaultSwaggerUrl(def, values) ?? null,
        swaggerUrlManaged: Boolean(def.managedSwaggerPath),
        explorerAuth: def.explorer?.authLabel ?? null,
        cronStates,
    };
}
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
export async function updateIntegration(id, input, actorId) {
    const def = await requireDefinition(id);
    const { Integration } = await models();
    const stored = await loadStoredIntegration(id);
    const before = buildResolvedIntegration(def, stored);
    const $set = {};
    const previousData = {};
    const newData = {};
    if (input.environment !== undefined && input.environment !== before.environment) {
        $set.environment = input.environment;
        previousData.environment = before.environment;
        newData.environment = input.environment;
    }
    if (input.debugMode !== undefined && input.debugMode !== before.debugMode) {
        $set.debugMode = input.debugMode;
        previousData.debugMode = before.debugMode;
        newData.debugMode = input.debugMode;
    }
    if (input.swaggerUrl !== undefined && def.managedSwaggerPath) {
        throw new IntegrationUpdateError("A documentação desta integração é servida pelo próprio app e não pode ser alterada");
    }
    if (input.swaggerUrl !== undefined) {
        const next = input.swaggerUrl.trim() || null;
        const previous = before.swaggerUrl ?? null;
        if (next !== previous) {
            $set.swaggerUrl = next;
            previousData.swaggerUrl = previous;
            newData.swaggerUrl = next;
        }
    }
    const beforeValues = before.values;
    for (const [key, value] of Object.entries(input.publicValues ?? {})) {
        if (value === undefined)
            continue;
        if (JSON.stringify(beforeValues[key]) === JSON.stringify(value))
            continue;
        $set[`publicValues.${key}`] = value;
        previousData[key] = beforeValues[key] ?? null;
        newData[key] = value;
    }
    // Trocar o modo (ex.: Pusher → Host próprio) exige o campo obrigatório do novo modo.
    const touchedPublic = Object.keys(input.publicValues ?? {});
    const missing = findMissingConditionalField(def.publicFields, { ...beforeValues, ...input.publicValues }, touchedPublic);
    if (missing)
        throw new IntegrationUpdateError(`${missing.label}: preenchimento obrigatório`);
    for (const [key, action] of Object.entries(input.secrets ?? {})) {
        if (!action)
            continue;
        const field = def.secretFields.find((item) => item.key === key);
        // Chaveiro: a chave em uso vem da lista de chaves nomeadas; um só caminho de gravação.
        if (field?.keyRing)
            throw new IntegrationUpdateError("Gerencie as chaves deste provedor na lista Chaves de API (aba Configuração)");
        if (field?.managed)
            throw new IntegrationUpdateError(`${field.label}: gravado só pela configuração automática da integração`);
        if (action.action === "clear") {
            $set[`secretValues.${key}`] = null;
            previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)";
            newData[key] = "(removido)";
            continue;
        }
        let box;
        try {
            box = runtime().secretBox.encrypt(action.value);
        }
        catch (error) {
            if (error instanceof SecretBoxKeyError) {
                throw new IntegrationUpdateError("Não é possível salvar campos privados: configure INTEGRATIONS_ENCRYPTION_KEY no servidor", 409);
            }
            throw error;
        }
        $set[`secretValues.${key}`] = box;
        previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)";
        newData[key] = "(alterado)";
    }
    if (Object.keys($set).length > 0) {
        if (!stored) {
            // Primeiro salvamento (sem seed): materializa o documento com o estado efetivo atual.
            const doc = new Integration({ integrationId: id, environment: before.environment, debugMode: before.debugMode, publicValues: {}, secretValues: {} });
            doc.set("_auditContext", createAuditContext(actorId));
            await doc.save();
        }
        await Integration.updateOne({ integrationId: id }, { $set, _auditContext: { userId: actorId } });
        invalidateStoredIntegrations();
        if (hasCronJobs(def) && input.publicValues?.jobs !== undefined) {
            const previousJobs = beforeValues.jobs ?? [];
            const affected = jobsToReschedule(previousJobs, input.publicValues.jobs);
            if (affected.length > 0) {
                const { rescheduleJobs } = await import("./scheduler.js");
                await rescheduleJobs(affected);
            }
        }
        await runtime().audit({
            userId: actorId,
            entidade: INTEGRATION_AUDIT_ENTITY,
            entidadeId: id,
            acao: stored ? "ATUALIZAR" : "CRIAR",
            antes: previousData,
            depois: newData,
        });
        // Integração ativável (campo `active`): a transição desligada → ligada dispara o gancho de ativação.
        if (isActivatable(def) && beforeValues.active !== true && newData.active === true)
            await runIntegrationEnableHook(def, actorId);
    }
    return getIntegrationDetail(id);
}
/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
export async function runIntegrationEnableHook(def, actorId) {
    const hook = serverAdapterFor(def)?.onEnable;
    if (!hook)
        return;
    try {
        await hook(actorId);
    }
    catch (error) {
        runtime().logger.error({ err: error, integrationId: def.id, userId: actorId }, "Falha na ação de ativação da integração");
    }
}
export async function listIntegrationLogs(id, options = {}) {
    const { IntegrationLog } = await models();
    const limit = Math.min(Math.max(options.limit ?? 500, 1), 2000);
    const query = { integrationId: id };
    if (options.after)
        query.ts = { $gt: options.after };
    // Escopo: só as linhas de um recurso da integração (ex.: uma central de desenvolvimento).
    if (options.scope)
        query["data.scope"] = options.scope;
    const docs = await IntegrationLog.find(query).sort({ ts: -1 }).limit(limit).lean();
    return docs.reverse().map((doc) => ({
        integrationId: doc.integrationId,
        level: doc.level,
        message: doc.message,
        data: doc.data,
        ts: new Date(doc.ts).toISOString(),
        instance: doc.instance,
    }));
}
