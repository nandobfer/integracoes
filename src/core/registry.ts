import type { CronJobDeclaration, CronJobCapabilities } from "./crons"
import { HOST_TAB_PARAM, isHostedIntegration, type IntegrationDefinition } from "./definition"

/**
 * Registro de integrações de um app: a lista ordenada das definições (da biblioteca e do próprio
 * app). É o ponto único que a central, as rotas, a autorização dos canais e o agendador consomem.
 * Integrações criadas em tempo de execução (ex.: provedores de IA customizados) entram por
 * `withDynamic`, que devolve outro registro sem mudar o original.
 */

export const DEFAULT_INTEGRATIONS_BASE_PATH = "/integracoes"

export type IntegrationPathMatch =
    | { kind: "list" }
    | { kind: "integration"; id: string; rest: string[] }
    | { kind: "redirect"; to: string }

export interface IntegrationRegistry {
    readonly basePath: string
    /** Todas as integrações ativas (inclusive filhas), na ordem do registro. */
    all(): readonly IntegrationDefinition[]
    /** Integrações "Em desenvolvimento" (só a linha informativa). */
    inDevelopment(): readonly IntegrationDefinition[]
    get(id: string): IntegrationDefinition | undefined
    require(id: string): IntegrationDefinition
    has(id: string): boolean
    /** Fora da lista principal: só as que não têm `parent`. */
    topLevel(): readonly IntegrationDefinition[]
    children(parentId: string): readonly IntegrationDefinition[]
    path(id: string): string
    hasCustomPath(id: string): boolean
    /** Interpreta os segmentos depois da base (`/integracoes/<...slug>`). */
    match(slug: readonly string[]): IntegrationPathMatch | null
    /** Rotinas internas declaradas pelas integrações, na ordem do registro. */
    cronJobs(): readonly CronJobDeclaration[]
    cronJobCapabilities(jobId: string): CronJobCapabilities
    withDynamic(extra: readonly IntegrationDefinition[]): IntegrationRegistry
}

/** Ordem da lista: `order` crescente; sem `order`, depois das ordenadas, na ordem do registro (ordenação estável). */
export function sortByOrder(definitions: readonly IntegrationDefinition[]): readonly IntegrationDefinition[] {
    if (!definitions.some((def) => def.order !== undefined)) return definitions
    return definitions
        .map((def, index) => ({ def, index }))
        .sort((a, b) => (a.def.order ?? Number.POSITIVE_INFINITY) - (b.def.order ?? Number.POSITIVE_INFINITY) || a.index - b.index)
        .map(({ def }) => def)
}

function trimSlashes(value: string): string {
    return value.replace(/^\/+|\/+$/g, "")
}

export function createIntegrationRegistry(options: { integrations: readonly IntegrationDefinition[]; basePath?: string }): IntegrationRegistry {
    const basePath = `/${trimSlashes(options.basePath ?? DEFAULT_INTEGRATIONS_BASE_PATH)}`
    const all = sortByOrder(options.integrations)
    const seen = new Set<string>()
    for (const def of all) {
        if (seen.has(def.id)) throw new Error(`Integração duplicada no registro: ${def.id}`)
        seen.add(def.id)
    }
    const active = all.filter((def) => def.status !== "in-development")
    const byId = new Map(active.map((def) => [def.id, def]))
    const relative = (def: IntegrationDefinition) => trimSlashes(def.path ?? def.id)
    // Caminhos mais longos primeiro: `ia/gemini` antes de `ia`. Hospedadas (aba da mãe) não têm página própria.
    const hosted = (def: IntegrationDefinition) => isHostedIntegration(def) && byId.has(def.parent)
    const byPath = active.filter((def) => !hosted(def)).sort((a, b) => relative(b).split("/").length - relative(a).split("/").length)

    const registry: IntegrationRegistry = {
        basePath,
        all: () => active,
        inDevelopment: () => all.filter((def) => def.status === "in-development"),
        get: (id) => byId.get(id),
        require(id) {
            const def = byId.get(id)
            if (!def) throw new Error(`Integração desconhecida: ${id}`)
            return def
        },
        has: (id) => byId.has(id),
        topLevel: () => active.filter((def) => !def.parent),
        children: (parentId) => active.filter((def) => def.parent === parentId),
        path(id) {
            const def = byId.get(id)
            const host = def && isHostedIntegration(def) ? byId.get(def.parent) : undefined
            if (def?.hostTab && host) return `${basePath}/${relative(host)}?${HOST_TAB_PARAM}=${encodeURIComponent(def.hostTab)}`
            return `${basePath}/${def ? relative(def) : id}`
        },
        hasCustomPath(id) {
            const def = byId.get(id)
            return def?.path !== undefined && relative(def) !== def.id
        },
        match(slug) {
            const segments = slug.filter(Boolean)
            if (segments.length === 0) return { kind: "list" }
            const joined = segments.join("/")
            const matches = (prefix: string) => joined === prefix || joined.startsWith(`${prefix}/`)
            // Hospedada (aba da mãe): o caminho próprio, os subcaminhos e os antigos levam à aba.
            for (const def of active) {
                if (!hosted(def)) continue
                const prefixes = [relative(def), ...(def.legacyPaths ?? []).map((legacy) => trimSlashes(legacy.replace(/\*$/, "")))]
                if (prefixes.some(matches)) return { kind: "redirect", to: registry.path(def.id) }
            }
            for (const def of active) {
                if (hosted(def)) continue
                for (const legacy of def.legacyPaths ?? []) {
                    if (legacy.endsWith("*")) {
                        // `ia/custom-*`: o último segmento começa com o prefixo; ele e o resto seguem depois do `path`.
                        const pattern = trimSlashes(legacy.slice(0, -1))
                        const parent = pattern.includes("/") ? pattern.slice(0, pattern.lastIndexOf("/") + 1) : ""
                        if (joined.startsWith(pattern) && joined.length > pattern.length) {
                            return { kind: "redirect", to: `${basePath}/${relative(def)}/${joined.slice(parent.length)}` }
                        }
                        continue
                    }
                    const prefix = trimSlashes(legacy)
                    if (joined === prefix || joined.startsWith(`${prefix}/`)) {
                        const rest = joined.slice(prefix.length)
                        return { kind: "redirect", to: `${basePath}/${relative(def)}${rest}` }
                    }
                }
            }
            for (const def of byPath) {
                const prefix = relative(def)
                if (joined === prefix || joined.startsWith(`${prefix}/`)) {
                    return { kind: "integration", id: def.id, rest: joined === prefix ? [] : joined.slice(prefix.length + 1).split("/") }
                }
            }
            // `/integracoes/<id>` de uma integração com caminho próprio redireciona para ele.
            const byOwnId = byId.get(segments[0]!)
            if (byOwnId && relative(byOwnId) !== byOwnId.id) {
                return { kind: "redirect", to: `${basePath}/${relative(byOwnId)}${segments.length > 1 ? `/${segments.slice(1).join("/")}` : ""}` }
            }
            return null
        },
        cronJobs() {
            // A primeira declaração de cada rotina vale (o app pode fixar a ordem declarando a lista inteira em Crons).
            const seenJobs = new Set<string>()
            return active.flatMap((def) => def.cronJobs ?? []).filter((item) => (seenJobs.has(item.job.id) ? false : (seenJobs.add(item.job.id), true)))
        },
        cronJobCapabilities(jobId) {
            const declarations = active.flatMap((def) => def.cronJobs ?? []).filter((item) => item.job.id === jobId)
            // Capacidades de todas as declarações da rotina, combinadas.
            return Object.assign({}, ...declarations.map((item) => item.capabilities ?? {}))
        },
        withDynamic(extra) {
            if (extra.length === 0) return registry
            return createIntegrationRegistry({ basePath, integrations: [...all, ...extra.filter((def) => !seen.has(def.id))] })
        },
    }
    return registry
}
