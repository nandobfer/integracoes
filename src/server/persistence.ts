import type { IntegrationHealthStatus } from "../core/dto"
import type { IntegrationLogLevel, IntegrationLogLine } from "../core/log-format"
import { runtime } from "./runtime"
import type { StoredApiKey, StoredIntegration } from "./store-types"

/**
 * Persistência da central, injetada pelo app (`createIntegrationsServer({ persistence })`). Sem ela, vale o
 * adaptador Mongoose da biblioteca (`mongoosePersistence`, em `/mongoose`), com as coleções de sempre
 * (`integration_configs`, `integration_statuses`, `integration_logs`, `integration_cron_jobs`, `api_tokens`).
 * Em testes, `memoryPersistence()` (em `/testing`) guarda tudo em memória.
 *
 * Toda gravação recebe o ator, para a auditoria do app (no Mongoose, o `_auditContext` do plugin de auditoria).
 */

export interface StoredIntegrationStatus {
    integrationId: string
    status?: IntegrationHealthStatus
    latencyMs?: number
    message?: string
    checkedAt?: Date
    source?: "manual" | "scheduler"
    /** Início do teste em andamento; `null` ao terminar. */
    runningSince?: Date | null
}

export interface StoredCronJobState {
    jobId: string
    scheduleSignature?: string
    nextRunAt?: Date
    lockedUntil?: Date | null
    lockedBy?: string | null
    lastRunAt?: Date | null
    lastFinishedAt?: Date | null
    lastStatus?: "ok" | "error" | null
    lastError?: string | null
    lastDurationMs?: number | null
}

/** Chaveiro de chaves de API nomeadas de uma integração. */
export interface StoredKeyRing {
    apiKeys?: StoredApiKey[]
    activeApiKeyId?: string | null
    selectedApiKeyIds?: string[]
}

export interface StoredLogLine {
    integrationId: string
    level: IntegrationLogLevel
    message: string
    data?: unknown
    ts: Date
    instance?: string
}

export interface ConfigsPersistence {
    /** Todas as configurações gravadas. */
    list(): Promise<StoredIntegration[]>
    exists(integrationId: string): Promise<boolean>
    /** Cria o documento vazio da integração (quem chama confere antes com `exists` ou pela leitura). */
    create(integrationId: string, actorId: string): Promise<void>
    /**
     * Grava campos por caminho: `publicValues.<campo>`, `secretValues.<campo>` (segredo já cifrado ou `null`) e
     * `swaggerUrl`.
     */
    set(integrationId: string, values: Record<string, unknown>, actorId: string): Promise<void>
    remove(integrationId: string): Promise<void>
}

/**
 * Operações atômicas do chaveiro. As que devolvem `boolean` respondem `false` quando a chave não existe mais
 * ou a condição lida mudou no meio (o chamador responde 404/409 sem auditar um sucesso que não houve).
 */
export interface KeyRingPersistence {
    get(integrationId: string): Promise<StoredKeyRing | null>
    /** Acrescenta a chave; `primary` a torna a principal e o único item do rodízio. */
    add(integrationId: string, key: StoredApiKey, options: { primary: boolean }, actorId: string): Promise<void>
    /** Atualiza campos da chave (`name`, `secret`, `billing`, `updatedAt`). */
    updateKey(integrationId: string, keyId: string, patch: Partial<Pick<StoredApiKey, "name" | "secret" | "billing" | "updatedAt">>, actorId: string): Promise<boolean>
    /** Sem principal válida (a lida é `expectedPrimaryId`): a chave vira a principal e o rodízio recomeça só com ela. */
    becomeSolePrimary(integrationId: string, keyId: string, expectedPrimaryId: string | null, actorId: string): Promise<boolean>
    /** Põe no rodízio a chave e a principal lida (documentos sem o campo ganham a principal explicitamente). */
    select(integrationId: string, keyId: string, primaryId: string | null, actorId: string): Promise<boolean>
    /** Tira do rodízio, só se a chave não virou a principal no meio. */
    unselect(integrationId: string, keyId: string, actorId: string): Promise<boolean>
    /** Torna a chave a principal e a põe no rodízio, junto com a principal anterior. */
    makePrimary(integrationId: string, keyId: string, previousPrimaryId: string | null, actorId: string): Promise<boolean>
    /** Remove a chave (e a tira do rodízio); `wasPrimary` limpa a principal. */
    remove(integrationId: string, keyId: string, options: { wasPrimary: boolean }, actorId: string): Promise<void>
}

export interface StatusesPersistence {
    list(integrationIds: readonly string[]): Promise<StoredIntegrationStatus[]>
    get(integrationId: string): Promise<StoredIntegrationStatus | null>
    /** Marca o teste em andamento (cria o status com `source` se ainda não houver). */
    markRunning(integrationId: string, source: "manual" | "scheduler", at: Date): Promise<void>
    /** Grava o resultado do teste e limpa o "em andamento". */
    save(integrationId: string, status: Required<Pick<StoredIntegrationStatus, "status" | "checkedAt" | "source">> & Pick<StoredIntegrationStatus, "latencyMs" | "message">): Promise<void>
}

export interface LogsPersistence {
    /** Grava uma linha de debug (o adaptador expira as linhas em 48 h). */
    append(line: StoredLogLine): Promise<void>
    /** As linhas mais recentes da integração (até `limit`), em ordem cronológica. */
    list(integrationId: string, options: { after?: Date; scope?: string; limit: number }): Promise<StoredLogLine[]>
}

export interface CronStatesPersistence {
    list(): Promise<StoredCronJobState[]>
    /** Cria o estado da rotina se não existir (sem efeito se existir). */
    ensure(jobId: string, initial: { scheduleSignature: string; nextRunAt: Date }): Promise<void>
    /** Grava o agendamento; `onlyIfSignatureChanged` só grava quando a assinatura salva é outra. Devolve se gravou. */
    reschedule(jobId: string, next: { scheduleSignature: string; nextRunAt: Date }, options: { onlyIfSignatureChanged: boolean; upsert: boolean }): Promise<boolean>
    /**
     * Reivindica o lease (livre ou vencido em `now`). `due` exige `nextRunAt <= now`; `nextRunAt` (opcional)
     * grava a próxima execução. Devolve se reivindicou.
     */
    claim(jobId: string, claim: { now: Date; lockedUntil: Date; lockedBy: string; due: boolean; nextRunAt?: Date }): Promise<boolean>
    /**
     * Adia a execução vencida (`nextRunAt <= now`) e livre de lease para `nextRunAt`, sem tocar no resultado (rotina
     * fora da janela de horário). Devolve se adiou.
     */
    defer(jobId: string, next: { now: Date; nextRunAt: Date }): Promise<boolean>
    /** Libera o lease desta instância e grava o resultado da execução. */
    finish(jobId: string, lockedBy: string, result: { lastFinishedAt: Date; lastStatus: "ok" | "error"; lastError: string | null; lastDurationMs: number }): Promise<void>
}

export interface ApiTokensPersistence {
    /** Tokens de sistema não revogados. */
    countActive(): Promise<number>
}

export interface IntegrationsPersistence {
    configs: ConfigsPersistence
    keyRing: KeyRingPersistence
    statuses: StatusesPersistence
    logs: LogsPersistence
    cronStates: CronStatesPersistence
    apiTokens: ApiTokensPersistence
}

let defaultLoading: Promise<IntegrationsPersistence> | null = null

/** Persistência em uso: a injetada pelo app ou o adaptador Mongoose (carregado sob demanda, uma vez). */
export async function persistence(): Promise<IntegrationsPersistence> {
    const injected = runtime().persistence
    if (injected) return injected
    return defaultPersistence()
}

export type PersistenceOverrides = { [K in keyof IntegrationsPersistence]?: Partial<IntegrationsPersistence[K]> }

/**
 * Troca só algumas operações da persistência; as demais vão para `base` (padrão: o adaptador Mongoose,
 * carregado só quando uma operação delegada é usada). Ex.: testes que leem configurações vazias.
 */
export function extendPersistence(overrides: PersistenceOverrides, base: () => Promise<IntegrationsPersistence> = defaultPersistence): IntegrationsPersistence {
    const group = <K extends keyof IntegrationsPersistence>(name: K): IntegrationsPersistence[K] =>
        new Proxy({} as IntegrationsPersistence[K], {
            get(_target, method: string | symbol) {
                // Não é uma promessa nem tem outras propriedades além das operações.
                if (typeof method !== "string" || method === "then") return undefined
                const own = (overrides[name] as Record<string, unknown> | undefined)?.[method]
                if (own) return own
                return async (...args: unknown[]) => {
                    const delegate = (await base())[name] as unknown as Record<string, (...params: unknown[]) => unknown>
                    return delegate[method]!(...args)
                }
            },
        })
    return { configs: group("configs"), keyRing: group("keyRing"), statuses: group("statuses"), logs: group("logs"), cronStates: group("cronStates"), apiTokens: group("apiTokens") }
}

function defaultPersistence(): Promise<IntegrationsPersistence> {
    defaultLoading ??= import("../mongoose/persistence")
        .then((module) => module.mongoosePersistence())
        .catch((error: unknown) => {
            defaultLoading = null
            throw error
        })
    return defaultLoading
}

export function toLogLine(line: StoredLogLine): IntegrationLogLine {
    return { integrationId: line.integrationId, level: line.level, message: line.message, data: line.data, ts: new Date(line.ts).toISOString(), instance: line.instance }
}
