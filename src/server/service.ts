import { persistence, toLogLine, type StoredCronJobState, type StoredIntegrationStatus } from "./persistence"
import { defaultSwaggerUrl, integrationSource, isActivatable, type IntegrationDefinition } from "../core/definition"
import { findMissingConditionalField, isCardManagedField } from "../core/fields"
import type { CronJobConfig } from "../core/crons"
import { scheduleSignature } from "../core/schedule"
import type { IntegrationLogLine } from "../core/log-format"
import type { IntegrationUpdateInput } from "../core/schemas"
import { INTEGRATION_UNTESTED_MESSAGE, type CronJobStateDto, type IntegrationCapabilities, type IntegrationDetailDto, type IntegrationHealthDto, type IntegrationListItemDto, type IntegrationSecretStateDto, type RevealedSecretDto } from "../core/dto"
import { buildResolvedIntegration, getIntegration, isIntegrationConfigured, managedSwaggerUrl } from "./config"
import { activeRegistry, requireDefinition, serverAdapterFor } from "./registry-runtime"
import { runtime, type IntegrationPermissionCheck } from "./runtime"
import { SecretBoxKeyError, type EncryptedSecret } from "./secret-box"
import { invalidateStoredIntegrations, loadStoredIntegration } from "./store"

export const INTEGRATION_AUDIT_ENTITY = "Integracao"

export class IntegrationUpdateError extends Error {
    constructor(
        message: string,
        readonly status: 400 | 404 | 409 = 400,
    ) {
        super(message)
        this.name = "IntegrationUpdateError"
    }
}

/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
export const RUNNING_STALE_MS = 75_000 // INTEGRATION_TEST_TIMEOUT_MS (60s) + 15s de folga

export function toHealth(
    status: StoredIntegrationStatus | null | undefined,
    now = Date.now(),
): IntegrationHealthDto {
    if (!status) return { status: "unknown" }
    const runningSince = status.runningSince ? new Date(status.runningSince).getTime() : null
    return {
        // Documento criado só pela marcação de início ainda não tem resultado.
        status: status.status ?? "unknown",
        latencyMs: status.latencyMs,
        message: status.message,
        checkedAt: status.checkedAt ? new Date(status.checkedAt).toISOString() : undefined,
        source: status.source,
        checking: runningSince !== null && now - runningSince < RUNNING_STALE_MS,
    }
}

/** A integração tem teste de conexão (o adaptador de servidor dela declara `tester`). */
export function isIntegrationTestable(def: Pick<IntegrationDefinition, "id" | "kind">): boolean {
    return Boolean(serverAdapterFor(def)?.tester)
}

/** Saúde exibida: sem teste de conexão, sempre o estado neutro (um `error` antigo gravado não vale mais). */
export function healthOf(def: Pick<IntegrationDefinition, "id" | "kind">, status: StoredIntegrationStatus | null | undefined, now = Date.now()): IntegrationHealthDto {
    return isIntegrationTestable(def) ? toHealth(status, now) : { status: "untested", message: INTEGRATION_UNTESTED_MESSAGE }
}

/** Ações liberadas na integração (sem verificador do app, tudo liberado). */
export function capabilitiesOf(def: IntegrationDefinition, check?: IntegrationPermissionCheck): IntegrationCapabilities {
    const can = (action: Parameters<IntegrationPermissionCheck>[0]) => (check ? check(action, def) : true)
    return { edit: can("edit"), explore: can("explore"), test: can("test"), logs: can("logs"), run: can("run"), reveal: can("reveal") }
}

/** Lista das integrações; com o verificador do app, só as que quem pediu pode ver. */
export async function listIntegrations(check?: IntegrationPermissionCheck): Promise<IntegrationListItemDto[]> {
    const registry = await activeRegistry()
    const defs = check ? registry.all().filter((def) => check("view", def)) : registry.all()
    const statuses = await (await persistence()).statuses.list(defs.map((d) => d.id))
    const statusById = new Map(statuses.map((s) => [s.integrationId, s]))

    return Promise.all(
        defs.map(async (def) => {
            const resolved = await getIntegration(def.id)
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
            }
        }),
    )
}

export function toCronStateDto(state: StoredCronJobState, now = Date.now()): CronJobStateDto {
    const iso = (d?: Date | null) => (d ? new Date(d).toISOString() : undefined)
    return {
        jobId: state.jobId,
        nextRunAt: iso(state.nextRunAt),
        lastRunAt: iso(state.lastRunAt),
        lastFinishedAt: iso(state.lastFinishedAt),
        lastStatus: state.lastStatus ?? null,
        lastError: state.lastError ?? null,
        lastDurationMs: state.lastDurationMs ?? null,
        running: Boolean(state.lockedUntil && new Date(state.lockedUntil).getTime() > now),
    }
}

/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
export function jobsToReschedule(previous: CronJobConfig[], next: CronJobConfig[]): CronJobConfig[] {
    const before = new Map(previous.map((job) => [job.id, job]))
    return next.filter((job) => {
        if (!job.enabled) return false
        const old = before.get(job.id)
        if (!old || !old.enabled) return true
        return scheduleSignature(old.schedule) !== scheduleSignature(job.schedule)
    })
}

/** A integração tem o campo `cron-jobs` (as rotinas do agendador). */
function hasCronJobs(def: IntegrationDefinition): boolean {
    return def.publicFields.some((field) => field.kind === "cron-jobs")
}

export async function getIntegrationDetail(id: string, check?: IntegrationPermissionCheck): Promise<IntegrationDetailDto> {
    const def = await requireDefinition(id)
    const store = await persistence()
    const stored = await loadStoredIntegration(id)
    const resolved = buildResolvedIntegration(def, stored)
    const status = await store.statuses.get(id)

    const publicValues: IntegrationDetailDto["publicValues"] = {}
    const values = resolved.values as Record<string, unknown>
    for (const field of def.publicFields) {
        if (isCardManagedField(field)) continue
        publicValues[field.key] = (values[field.key] as IntegrationDetailDto["publicValues"][string] | undefined) ?? null
    }

    // NUNCA devolve o valor de um segredo — só se está configurado e de onde vem.
    const secrets: Record<string, IntegrationSecretStateDto> = {}
    for (const field of def.secretFields) {
        const source = resolved.secretSources[field.key] ?? "none"
        secrets[field.key] = { configured: source !== "none", source, unreadable: resolved.secretErrors.includes(field.key) }
    }

    let cronStates: CronJobStateDto[] | undefined
    if (hasCronJobs(def)) {
        const states = await store.cronStates.list()
        cronStates = states.map((state) => toCronStateDto(state))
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
    }
}

/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
export async function updateIntegration(id: string, input: IntegrationUpdateInput, actorId: string, check?: IntegrationPermissionCheck): Promise<IntegrationDetailDto> {
    const def = await requireDefinition(id)
    const stored = await loadStoredIntegration(id)
    const before = buildResolvedIntegration(def, stored)

    const $set: Record<string, unknown> = {}
    const previousData: Record<string, unknown> = {}
    const newData: Record<string, unknown> = {}

    if (input.swaggerUrl !== undefined && def.managedSwaggerPath) {
        throw new IntegrationUpdateError("A documentação desta integração é servida pelo próprio app e não pode ser alterada")
    }
    if (input.swaggerUrl !== undefined) {
        const next = input.swaggerUrl.trim() || null
        const previous = before.swaggerUrl ?? null
        if (next !== previous) {
            $set.swaggerUrl = next
            previousData.swaggerUrl = previous
            newData.swaggerUrl = next
        }
    }

    const beforeValues = before.values as Record<string, unknown>
    for (const [key, value] of Object.entries(input.publicValues ?? {})) {
        if (value === undefined) continue
        if (JSON.stringify(beforeValues[key]) === JSON.stringify(value)) continue
        $set[`publicValues.${key}`] = value
        previousData[key] = beforeValues[key] ?? null
        newData[key] = value
    }

    // Trocar o modo (ex.: Pusher → Host próprio) exige o campo obrigatório do novo modo.
    const touchedPublic = Object.keys(input.publicValues ?? {})
    const missing = findMissingConditionalField(def.publicFields, { ...beforeValues, ...input.publicValues }, touchedPublic)
    if (missing) throw new IntegrationUpdateError(`${missing.label}: preenchimento obrigatório`)

    for (const [key, action] of Object.entries(input.secrets ?? {})) {
        if (!action) continue
        const field = def.secretFields.find((item) => item.key === key)
        // Chaveiro: a chave em uso vem da lista de chaves nomeadas; um só caminho de gravação.
        if (field?.keyRing) throw new IntegrationUpdateError("Gerencie as chaves deste provedor na lista Chaves de API (aba Configuração)")
        if (field?.managed) throw new IntegrationUpdateError(`${field.label}: gravado só pela configuração automática da integração`)
        if (action.action === "clear") {
            $set[`secretValues.${key}`] = null
            previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)"
            newData[key] = "(removido)"
            continue
        }
        let box: EncryptedSecret
        try {
            box = runtime().secretBox.encrypt(action.value)
        } catch (error) {
            if (error instanceof SecretBoxKeyError) {
                throw new IntegrationUpdateError("Não é possível salvar campos privados: configure INTEGRATIONS_ENCRYPTION_KEY no servidor", 409)
            }
            throw error
        }
        $set[`secretValues.${key}`] = box
        previousData[key] = before.secretSources[key] === "none" ? "(vazio)" : "(configurado)"
        newData[key] = "(alterado)"
    }

    if (Object.keys($set).length > 0) {
        if (!stored) {
            // Primeiro salvamento (sem seed): materializa o documento com o estado efetivo atual.
            await (await persistence()).configs.create(id, actorId)
        }
        await (await persistence()).configs.set(id, $set, actorId)
        invalidateStoredIntegrations()

        if (hasCronJobs(def) && input.publicValues?.jobs !== undefined) {
            const previousJobs = (beforeValues.jobs as CronJobConfig[] | undefined) ?? []
            const affected = jobsToReschedule(previousJobs, input.publicValues.jobs as CronJobConfig[])
            if (affected.length > 0) {
                const { rescheduleJobs } = await import("./scheduler")
                await rescheduleJobs(affected)
            }
        }

        await runtime().audit({
            userId: actorId,
            entidade: INTEGRATION_AUDIT_ENTITY,
            entidadeId: id,
            acao: stored ? "ATUALIZAR" : "CRIAR",
            antes: previousData,
            depois: newData,
        })

        // Integração ativável (campo `active`): a transição desligada → ligada dispara o gancho de ativação.
        if (isActivatable(def) && beforeValues.active !== true && newData.active === true) await runIntegrationEnableHook(def, actorId)
    }

    return getIntegrationDetail(id, check)
}

/**
 * Valor salvo de um campo privado em texto claro (botão "Visualizar" da tela), vindo do banco ou do ambiente.
 * Chaveiro e segredos gerenciados pela configuração automática nunca são revelados. A auditoria registra quem
 * revelou, qual campo e a origem — nunca o valor; o log também não leva o valor.
 */
export async function revealIntegrationSecret(id: string, key: string, actorId: string): Promise<RevealedSecretDto> {
    const def = await requireDefinition(id)
    const field = def.secretFields.find((item) => item.key === key)
    if (!field) throw new IntegrationUpdateError("Campo privado não encontrado", 404)
    if (field.keyRing || isCardManagedField(field)) throw new IntegrationUpdateError(`${field.label}: este valor não pode ser exibido`)
    const resolved = buildResolvedIntegration(def, await loadStoredIntegration(id))
    if (resolved.secretErrors.includes(key)) throw new IntegrationUpdateError("O valor salvo não pôde ser lido com a chave de criptografia atual", 409)
    const source = resolved.secretSources[key] ?? "none"
    const value = (resolved.values as Record<string, unknown>)[key]
    if (source === "none" || typeof value !== "string") throw new IntegrationUpdateError(`${field.label}: não configurado`, 404)
    await runtime().audit({
        userId: actorId,
        entidade: INTEGRATION_AUDIT_ENTITY,
        entidadeId: id,
        acao: "REVELAR_SEGREDO",
        depois: { campo: key, origem: source },
    })
    runtime().logger.info({ integrationId: id, key, source, userId: actorId }, "[integrations] Campo privado revelado")
    return { value, source }
}

/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
export async function runIntegrationEnableHook(def: IntegrationDefinition, actorId: string): Promise<void> {
    const hook = serverAdapterFor(def)?.onEnable
    if (!hook) return
    try {
        await hook(actorId)
    } catch (error) {
        runtime().logger.error({ err: error, integrationId: def.id, userId: actorId }, "Falha na ação de ativação da integração")
    }
}

export async function listIntegrationLogs(id: string, options: { after?: Date; limit?: number; scope?: string } = {}): Promise<IntegrationLogLine[]> {
    const limit = Math.min(Math.max(options.limit ?? 500, 1), 2000)
    // Escopo: só as linhas de um recurso da integração (ex.: uma central de desenvolvimento).
    const lines = await (await persistence()).logs.list(id, { after: options.after, scope: options.scope, limit })
    return lines.map(toLogLine)
}

