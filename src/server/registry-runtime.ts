import type { IntegrationDefinition } from "../core/definition"
import type { IntegrationRegistry } from "../core/registry"
import type { IntegrationServerAdapter } from "./adapter"
import { runtime } from "./runtime"

/**
 * Registro efetivo no servidor: o registro do app mais as integrações criadas em tempo de execução
 * (`dynamicChildren` dos adaptadores). Cache curto por processo; quem cria/remove invalida.
 */

const DYNAMIC_TTL_MS = 10_000
let dynamicCache: { at: number; registry: IntegrationRegistry } | null = null
let dynamicInflight: Promise<IntegrationRegistry> | null = null

export function invalidateDynamicIntegrations(): void {
    dynamicCache = null
}

async function loadDynamic(): Promise<IntegrationRegistry> {
    const deps = runtime()
    const extra: IntegrationDefinition[] = []
    for (const adapter of deps.adapters) {
        if (!adapter.dynamicChildren) continue
        try {
            extra.push(...(await adapter.dynamicChildren()))
        } catch (error) {
            deps.logger.warn({ err: error instanceof Error ? error.message : error, adapter: adapter.id ?? adapter.kind }, "[integrations] Falha ao carregar integrações dinâmicas")
        }
    }
    return deps.registry.withDynamic(extra)
}

export async function activeRegistry(): Promise<IntegrationRegistry> {
    const deps = runtime()
    if (!deps.adapters.some((adapter) => adapter.dynamicChildren)) return deps.registry
    if (process.env.NEXT_PHASE === "phase-production-build") return deps.registry
    if (dynamicCache && Date.now() - dynamicCache.at < DYNAMIC_TTL_MS) return dynamicCache.registry
    if (!dynamicInflight) {
        dynamicInflight = loadDynamic()
            .then((registry) => {
                dynamicCache = { at: Date.now(), registry }
                return registry
            })
            .finally(() => {
                dynamicInflight = null
            })
    }
    return dynamicInflight
}

export async function getDefinition(id: string): Promise<IntegrationDefinition | undefined> {
    const deps = runtime()
    const fixed = deps.registry.get(id)
    if (fixed) return fixed
    const mayBeDynamic = deps.adapters.some((adapter) => adapter.dynamicChildren && (!adapter.dynamicIdPattern || adapter.dynamicIdPattern.test(id)))
    return mayBeDynamic ? (await activeRegistry()).get(id) : undefined
}

export async function requireDefinition(id: string): Promise<IntegrationDefinition> {
    const def = await getDefinition(id)
    if (!def) throw new Error(`Integração desconhecida: ${id}`)
    return def
}

export function serverAdapterFor(def: Pick<IntegrationDefinition, "id" | "kind">): IntegrationServerAdapter | undefined {
    const adapters = runtime().adapters
    return adapters.find((adapter) => adapter.id === def.id) ?? (def.kind ? adapters.find((adapter) => adapter.kind === def.kind && !adapter.id) : undefined)
}
