import { createHash } from "crypto"
import { defaultSwaggerUrl, type IntegrationDefinition } from "../core/definition"
import { isConditionMet, isPublicFieldVisible, type PublicFieldDef, type PublicFieldValue } from "../core/fields"
import type { CronJobConfig } from "../core/crons"
import type { SecretSource } from "../core/dto"
import { requireDefinition, serverAdapterFor } from "./registry-runtime"
import { readEnv, runtime } from "./runtime"
import { isEncryptedSecret } from "./secret-box"
import { loadStoredIntegration } from "./store"
import type { StoredApiKey, StoredIntegration } from "./store-types"

/**
 * Resolvedor de configuração das integrações — SOMENTE servidor.
 *
 * Precedência por campo: valor no banco → variável de ambiente legada → default do código.
 * Segredos: valor cifrado no banco (decifrado aqui) → ambiente. Um segredo limpo explicitamente
 * (`null` no banco) NÃO cai no ambiente: limpar significa desligar.
 */

export interface ResolvedIntegration<Values = Record<string, unknown>> {
    id: string
    /** Documentação Swagger (OpenAPI 3.x) cadastrada; sem fallback do ambiente. */
    swaggerUrl?: string
    values: Values
    /** Hash dos valores efetivos. Singletons se reconstroem quando ele muda. */
    version: string
    /** De onde veio cada segredo — a tela mostra sem nunca devolver o valor. */
    secretSources: Record<string, SecretSource>
    /** Segredos que existem no banco mas não puderam ser decifrados. */
    secretErrors: string[]
    stored: boolean
}

export function coercePublicValue(field: PublicFieldDef, raw: unknown): PublicFieldValue | undefined {
    if (raw === undefined || raw === null) return undefined
    switch (field.kind) {
        case "number": {
            const n = typeof raw === "number" ? raw : Number(String(raw).trim())
            return Number.isFinite(n) ? n : undefined
        }
        case "boolean":
            if (typeof raw === "boolean") return raw
            return ["true", "1"].includes(String(raw).trim().toLowerCase())
        case "cron-jobs":
            return Array.isArray(raw) ? (raw as CronJobConfig[]) : undefined
        default: {
            const s = String(raw).trim()
            return s === "" ? undefined : s
        }
    }
}

/** Valor efetivo de um campo público, com a precedência banco → env → default. */
export function resolvePublicField(field: PublicFieldDef, stored: StoredIntegration | null): PublicFieldValue | undefined {
    if (stored && Object.prototype.hasOwnProperty.call(stored.publicValues ?? {}, field.key)) {
        const fromDb = coercePublicValue(field, stored.publicValues[field.key])
        // Campo salvo vazio: respeita o vazio, exceto quando há default (ex.: URL da API).
        return fromDb ?? (field.defaultValue as PublicFieldValue | undefined)
    }
    const fromEnv = coercePublicValue(field, readEnv(field.env))
    if (fromEnv !== undefined) return fromEnv
    return field.defaultValue
}

function resolveSecret(
    key: string,
    env: readonly string[] | undefined,
    stored: StoredIntegration | null,
    integrationId: string,
    errors: string[],
): { value?: string; source: SecretSource } {
    const secretValues = stored?.secretValues ?? {}
    if (stored && Object.prototype.hasOwnProperty.call(secretValues, key)) {
        const box = secretValues[key]
        if (box === null) return { source: "none" }
        if (isEncryptedSecret(box)) {
            try {
                return { value: runtime().secretBox.decrypt(box), source: "db" }
            } catch (error) {
                errors.push(key)
                runtime().logger.error(
                    { integrationId, key, err: error instanceof Error ? error.message : error },
                    "[integrations] Falha ao descriptografar segredo; usando fallback do .env",
                )
            }
        }
    }
    const fromEnv = readEnv(env)
    return fromEnv ? { value: fromEnv, source: "env" } : { source: "none" }
}

/**
 * Segredo do chaveiro: o valor é o da chave **principal**. Sem principal, o segredo não existe
 * (integração não configurada). O `secretValues[key]` legado é ignorado (fica só como cópia de
 * segurança de migrações antigas).
 */
function resolveKeyRingSecret(key: string, stored: StoredIntegration | null, integrationId: string, errors: string[]): { value?: string; source: SecretSource } {
    const active = activeApiKeyOf(stored)
    if (!active) return { source: "none" }
    if (isEncryptedSecret(active.secret)) {
        try {
            return { value: runtime().secretBox.decrypt(active.secret), source: "db" }
        } catch (error) {
            runtime().logger.error({ integrationId, key, err: error instanceof Error ? error.message : error }, "[integrations] Falha ao descriptografar a chave ativa do chaveiro")
        }
    }
    errors.push(key)
    return { source: "none" }
}

/**
 * Chaveiro em rodízio (`keyRingRotation`): a primeira chave em uso que decifra, na ordem de cadastro. Chaveiro vazio
 * cai no ambiente; com chaves cadastradas e nenhuma em uso (ou ilegível), o segredo fica vazio.
 */
function resolveRotationKeyRingSecret(key: string, env: readonly string[] | undefined, stored: StoredIntegration | null, integrationId: string, errors: string[]): { value?: string; source: SecretSource } {
    if (!stored?.apiKeys?.length) {
        const fromEnv = readEnv(env)
        return fromEnv ? { value: fromEnv, source: "env" } : { source: "none" }
    }
    const selected = rotationApiKeysOf(stored)
    if (selected.length === 0) return { source: "none" }
    for (const item of selected) {
        if (!isEncryptedSecret(item.secret)) continue
        try {
            const value = runtime().secretBox.decrypt(item.secret)
            if (value.trim()) return { value, source: "db" }
        } catch (error) {
            runtime().logger.error({ integrationId, key, keyId: item.id, err: error instanceof Error ? error.message : error }, "[integrations] Falha ao descriptografar uma chave em uso do chaveiro")
        }
    }
    errors.push(key)
    return { source: "none" }
}

/** Chaves em uso de um chaveiro em rodízio (sem principal), na ordem de cadastro (`createdAt`, depois `id`). */
export function rotationApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "selectedApiKeyIds"> | null): StoredApiKey[] {
    const ids = new Set(stored?.selectedApiKeyIds ?? [])
    if (ids.size === 0) return []
    return (stored?.apiKeys ?? []).filter((item) => ids.has(item.id)).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id))
}

/** Chave principal do chaveiro (`null` sem chaveiro, sem principal ou com o id inexistente). */
export function activeApiKeyOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId"> | null): StoredApiKey | null {
    if (!stored?.activeApiKeyId) return null
    return stored.apiKeys?.find((item) => item.id === stored.activeApiKeyId) ?? null
}

/**
 * Chaves em uso no rodízio, da mais antiga para a mais nova. Sem principal válida: `[]` (não
 * configurado). A principal sempre entra; ids que não existem mais saem; sem o campo, o rodízio é só
 * a principal.
 */
export function selectedApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId" | "selectedApiKeyIds"> | null): StoredApiKey[] {
    const primary = activeApiKeyOf(stored)
    if (!primary) return []
    const ids = new Set([primary.id, ...(stored?.selectedApiKeyIds ?? [])])
    return (stored?.apiKeys ?? []).filter((item) => ids.has(item.id)).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id))
}

export function buildResolvedIntegration<Values = Record<string, unknown>>(def: IntegrationDefinition, stored: StoredIntegration | null): ResolvedIntegration<Values> {
    let values: Record<string, unknown> = {}
    for (const field of def.publicFields) values[field.key] = resolvePublicField(field, stored)

    const secretSources: Record<string, SecretSource> = {}
    const secretErrors: string[] = []
    for (const field of def.secretFields) {
        const { value, source } = field.keyRing
            ? field.keyRingRotation
                ? resolveRotationKeyRingSecret(field.key, field.env, stored, def.id, secretErrors)
                : resolveKeyRingSecret(field.key, stored, def.id, secretErrors)
            : resolveSecret(field.key, field.env, stored, def.id, secretErrors)
        values[field.key] = value
        secretSources[field.key] = source
    }

    const adapter = serverAdapterFor(def)
    if (adapter?.resolveValues) values = adapter.resolveValues(values)

    // Chaveiro em rodízio: trocar as chaves em uso também muda a versão (clientes em cache se refazem).
    const rotation = def.secretFields.some((field) => field.keyRing && field.keyRingRotation) ? rotationApiKeysOf(stored).map((item) => item.id) : []
    const version = createHash("sha1")
        .update(JSON.stringify(rotation.length ? [values, rotation] : values))
        .digest("hex")
        .slice(0, 12)

    return {
        id: def.id,
        swaggerUrl: stored?.swaggerUrl?.trim() || undefined,
        values: values as Values,
        version,
        secretSources,
        secretErrors,
        stored: stored !== null,
    }
}

/**
 * Todos os campos obrigatórios preenchidos (públicos visíveis fora de card e segredos legíveis)?
 * Não diz se a conexão funciona — isso é o status do teste.
 */
export function isIntegrationConfigured(def: Pick<IntegrationDefinition, "publicFields" | "secretFields">, resolved: Pick<ResolvedIntegration, "values" | "secretSources" | "secretErrors">): boolean {
    const values = resolved.values as Record<string, unknown>
    const publicOk = def.publicFields.every((field) => {
        if (!field.required || field.group || !isPublicFieldVisible(field, def.publicFields, values)) return true
        const value = values[field.key]
        return value !== undefined && value !== null && String(value).trim() !== ""
    })
    const secretsOk = def.secretFields.every((field) => {
        if (field.group || field.managed) return true
        const required = field.required || (field.requiredWhen !== undefined && isConditionMet(field.requiredWhen, def.publicFields, values))
        return !required || (resolved.secretSources[field.key] !== "none" && !resolved.secretErrors.includes(field.key))
    })
    return publicOk && secretsOk
}

async function safeLoad(id: string): Promise<StoredIntegration | null> {
    try {
        return await loadStoredIntegration(id)
    } catch (error) {
        // Banco indisponível não pode derrubar a integração: o ambiente continua valendo.
        runtime().logger.warn({ integrationId: id, err: error instanceof Error ? error.message : error }, "[integrations] Configuração do banco indisponível; usando .env")
        return null
    }
}

export async function getIntegration<Values = Record<string, unknown>>(id: string): Promise<ResolvedIntegration<Values>> {
    const def = await requireDefinition(id)
    const resolved = buildResolvedIntegration<Values>(def, await safeLoad(id))
    const managed = await managedSwaggerUrl(def)
    if (managed) return { ...resolved, swaggerUrl: managed }
    if (!resolved.swaggerUrl) {
        const fallback = defaultSwaggerUrl(def, resolved.values as Record<string, unknown>)
        if (fallback) return { ...resolved, swaggerUrl: fallback }
    }
    return resolved
}

/** Documentação servida pela própria aplicação (`managedSwaggerPath`): URL interna + caminho. */
export async function managedSwaggerUrl(def: Pick<IntegrationDefinition, "managedSwaggerPath">): Promise<string | undefined> {
    if (!def.managedSwaggerPath) return undefined
    return `${await getInternalBaseUrl()}${def.managedSwaggerPath}`
}

export async function getIntegrationConfig<Values = Record<string, unknown>>(id: string): Promise<Values> {
    return (await getIntegration<Values>(id)).values
}

/** URL padrão para o servidor chamar a si mesmo: a porta do processo. */
export function defaultInternalBaseUrl(): string {
    const deps = runtime()
    const port = deps.port ?? (deps.env ?? process.env).PORT?.trim() ?? "3100"
    return `http://127.0.0.1:${port || "3100"}`
}

function appendBasePath(url: string): string {
    const raw = (runtime().basePath ?? "").trim().replace(/^\/+|\/+$/g, "")
    const base = raw ? `/${raw}` : ""
    const trimmed = url.replace(/\/+$/, "")
    if (!base || trimmed.endsWith(base)) return trimmed
    return `${trimmed}${base}`
}

/** Id da integração Crons (dona da URL base interna). */
export const CRONS_INTEGRATION_ID = "crons"

/**
 * URL para o servidor chamar a si mesmo (crons e teste da API interna), já com o subcaminho público
 * (`basePath`): os chamadores só acrescentam `/api/...`. Vem do campo `internalBaseUrl` da
 * integração Crons, quando registrada.
 */
export async function getInternalBaseUrl(): Promise<string> {
    let configured: string | undefined
    if (runtime().registry.has(CRONS_INTEGRATION_ID)) {
        const values = await getIntegrationConfig<{ internalBaseUrl?: string }>(CRONS_INTEGRATION_ID)
        configured = values.internalBaseUrl?.trim()
    }
    return appendBasePath(configured || defaultInternalBaseUrl())
}
