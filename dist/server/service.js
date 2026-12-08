import { persistence, toLogLine } from "./persistence.js";
import { defaultSwaggerUrl, integrationSource, isActivatable } from "../core/definition.js";
import { findMissingConditionalField, isCardManagedField } from "../core/fields.js";
import { scheduleSignature } from "../core/schedule.js";
import { INTEGRATION_UNTESTED_MESSAGE } from "../core/dto.js";
import { buildResolvedIntegration, getIntegration, isIntegrationConfigured, managedSwaggerUrl } from "./config.js";
import { activeRegistry, requireDefinition, serverAdapterFor } from "./registry-runtime.js";
import { runtime } from "./runtime.js";
import { SecretBoxKeyError } from "./secret-box.js";
import { invalidateStoredIntegrations, loadStoredIntegration } from "./store.js";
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
/** A integração tem teste de conexão (o adaptador de servidor dela declara `tester`). */
export function isIntegrationTestable(def) {
    return Boolean(serverAdapterFor(def)?.tester);
}
/** Saúde exibida: sem teste de conexão, sempre o estado neutro (um `error` antigo gravado não vale mais). */
export function healthOf(def, status, now = Date.now()) {
    return isIntegrationTestable(def) ? toHealth(status, now) : { status: "untested", message: INTEGRATION_UNTESTED_MESSAGE };
}
/** Ações liberadas na integração (sem verificador do app, tudo liberado). */
export function capabilitiesOf(def, check) {
    const can = (action) => (check ? check(action, def) : true);
    return { edit: can("edit"), explore: can("explore"), test: can("test"), logs: can("logs"), run: can("run"), reveal: can("reveal") };
}
/** Lista das integrações; com o verificador do app, só as que quem pediu pode ver. */
export async function listIntegrations(check) {
    const registry = await activeRegistry();
    const defs = check ? registry.all().filter((def) => check("view", def)) : registry.all();
    const statuses = await (await persistence()).statuses.list(defs.map((d) => d.id));
    const statusById = new Map(statuses.map((s) => [s.integrationId, s]));
    return Promise.all(defs.map(async (def) => {
        const resolved = await getIntegration(def.id);
        return {
            id: def.id,
            name: def.name,
            description: def.description,
            source: integrationSource(def),
            ...(def.icon ? { icon: def.icon } : {}),
            health: healthOf(def, statusById.get(def.id)),
            testable: isIntegrationTestable(def),
            ...(def.parent ? { parent: def.parent } : {}),
            ...(def.parent && def.hostTab ? { hostTab: def.hostTab } : {}),
            ...(def.kind ? { kind: def.kind } : {}),
            path: registry.path(def.id),
            configured: isIntegrationConfigured(def, resolved),
            capabilities: capabilitiesOf(def, check),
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
export async function getIntegrationDetail(id, check) {
    const def = await requireDefinition(id);
    const store = await persistence();
    const stored = await loadStoredIntegration(id);
    const resolved = buildResolvedIntegration(def, stored);
    const status = await store.statuses.get(id);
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
        const states = await store.cronStates.list();
        cronStates = states.map((state) => toCronStateDto(state));
    }
    return {
        id,
        name: def.name,
        description: def.description,
        definition: def,
        publicValues,
        secrets,
        encryptionKeyConfigured: runtime().secretBox.isConfigured(),
        stored: resolved.stored,
        updatedAt: stored?.updatedAt ? new Date(stored.updatedAt).toISOString() : undefined,
        updatedBy: stored?.updatedBy,
        health: healthOf(def, status),
        testable: isIntegrationTestable(def),
        swaggerUrl: (await managedSwaggerUrl(def)) ?? resolved.swaggerUrl ?? defaultSwaggerUrl(def, values) ?? null,
        swaggerUrlManaged: Boolean(def.managedSwaggerPath),
        explorerAuth: def.explorer?.authLabel ?? null,
        cronStates,
        capabilities: capabilitiesOf(def, check),
    };
}
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
export async function updateIntegration(id, input, actorId, check) {
    const def = await requireDefinition(id);
    const stored = await loadStoredIntegration(id);
    const before = buildResolvedIntegration(def, stored);
    const $set = {};
    const previousData = {};
    const newData = {};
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
            await (await persistence()).configs.create(id, actorId);
        }
        await (await persistence()).configs.set(id, $set, actorId);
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
    return getIntegrationDetail(id, check);
}
/**
 * Valor salvo de um campo privado em texto claro (botão "Visualizar" da tela), vindo do banco ou do ambiente.
 * Chaveiro e segredos gerenciados pela configuração automática nunca são revelados. A auditoria registra quem
 * revelou, qual campo e a origem — nunca o valor; o log também não leva o valor.
 */
export async function revealIntegrationSecret(id, key, actorId) {
    const def = await requireDefinition(id);
    const field = def.secretFields.find((item) => item.key === key);
    if (!field)
        throw new IntegrationUpdateError("Campo privado não encontrado", 404);
    if (field.keyRing || isCardManagedField(field))
        throw new IntegrationUpdateError(`${field.label}: este valor não pode ser exibido`);
    const resolved = buildResolvedIntegration(def, await loadStoredIntegration(id));
    if (resolved.secretErrors.includes(key))
        throw new IntegrationUpdateError("O valor salvo não pôde ser lido com a chave de criptografia atual", 409);
    const source = resolved.secretSources[key] ?? "none";
    const value = resolved.values[key];
    if (source === "none" || typeof value !== "string")
        throw new IntegrationUpdateError(`${field.label}: não configurado`, 404);
    await runtime().audit({
        userId: actorId,
        entidade: INTEGRATION_AUDIT_ENTITY,
        entidadeId: id,
        acao: "REVELAR_SEGREDO",
        depois: { campo: key, origem: source },
    });
    runtime().logger.info({ integrationId: id, key, source, userId: actorId }, "[integrations] Campo privado revelado");
    return { value, source };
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
    const limit = Math.min(Math.max(options.limit ?? 500, 1), 2000);
    // Escopo: só as linhas de um recurso da integração (ex.: uma central de desenvolvimento).
    const lines = await (await persistence()).logs.list(id, { after: options.after, scope: options.scope, limit });
    return lines.map(toLogLine);
}
