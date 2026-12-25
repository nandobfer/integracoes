/**
 * Catálogo de telemetria: as únicas operações que o app pode medir. Módulo puro, sem React, Mongoose nem a central
 * de integrações. Nome, resultado e tipo de erro são fechados: nada digitado, nenhum id e nenhum caminho viram dado.
 */

export const TELEMETRY_SIDES = ["browser", "server"] as const
export type TelemetrySide = (typeof TELEMETRY_SIDES)[number]

export const TELEMETRY_OUTCOMES = ["ok", "error", "cancelled"] as const
export type TelemetryOutcome = (typeof TELEMETRY_OUTCOMES)[number]

export const TELEMETRY_ERROR_TYPES = ["validation", "unauthorized", "not_found", "conflict", "rate_limited", "timeout", "network", "server", "unknown"] as const
export type TelemetryErrorType = (typeof TELEMETRY_ERROR_TYPES)[number]

export const TELEMETRY_ENVIRONMENTS = ["production", "preview", "development"] as const
export type TelemetryEnvironment = (typeof TELEMETRY_ENVIRONMENTS)[number]

/** Limites superiores (segundos) das faixas do histograma, comuns ao Prometheus e aos resumos por hora. */
export const TELEMETRY_BUCKETS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30] as const

/** Histograma comum das operações do catálogo (a contagem dele dá o total). */
export const TELEMETRY_OPERATION_METRIC = "app_operation_duration_seconds"

/**
 * Operações do navegador pela idade da versão da página (`release_age`): `0` é a do servidor, `1` a anterior a ela, até
 * `TELEMETRY_RELEASE_AGES`; o resto é `other`. O histórico de deploys do app traduz a idade em build, que não vira label.
 */
export const TELEMETRY_RELEASE_METRIC = "app_operation_release_total"
export const TELEMETRY_RELEASE_AGES = 5

export interface TelemetryOperationDef {
    /** Ex.: `tasks.list.filter` (minúsculas, segmentos separados por ponto). */
    readonly name: string
    /** Área do produto (ex.: `tasks`). */
    readonly feature: string
    readonly side: TelemetrySide
    /** Nome exibido nos diagnósticos. */
    readonly label: string
    readonly description?: string
    /** Evento de produto (ex.: Umami) emitido quando a operação termina com `ok`, na mesma amostra. */
    readonly event?: string
    /** Resultados possíveis; padrão: todos. Declarar só os que existem reduz as séries. Um resultado de fora nunca é contado. */
    readonly outcomes?: readonly TelemetryOutcome[]
}

export const telemetryOutcomesOf = (operation: Pick<TelemetryOperationDef, "outcomes">): readonly TelemetryOutcome[] => operation.outcomes ?? TELEMETRY_OUTCOMES

export interface TelemetryCatalog<Name extends string = string> {
    readonly operations: readonly TelemetryOperationDef[]
    readonly names: readonly Name[]
    get(name: string): TelemetryOperationDef | undefined
}

const OPERATION_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,3}$/
const SLUG = /^[a-z][a-z0-9_]{0,49}$/
const MAX_OPERATIONS = 100

/** Valida e congela o catálogo. Nome fora do formato ou repetido falha na carga do app, não em produção. */
export function defineTelemetryCatalog<const Ops extends readonly TelemetryOperationDef[]>(operations: Ops): TelemetryCatalog<Ops[number]["name"]> {
    if (operations.length > MAX_OPERATIONS) throw new Error(`Catálogo de telemetria: no máximo ${MAX_OPERATIONS} operações`)
    const byName = new Map<string, TelemetryOperationDef>()
    for (const operation of operations) {
        if (!OPERATION_NAME.test(operation.name) || operation.name.length > 80) throw new Error(`Catálogo de telemetria: nome inválido "${operation.name}"`)
        if (!SLUG.test(operation.feature)) throw new Error(`Catálogo de telemetria: área inválida em "${operation.name}"`)
        if (operation.event !== undefined && !SLUG.test(operation.event)) throw new Error(`Catálogo de telemetria: evento inválido em "${operation.name}"`)
        const { outcomes } = operation
        if (outcomes && (outcomes.length === 0 || new Set(outcomes).size !== outcomes.length || outcomes.some((outcome) => !TELEMETRY_OUTCOMES.includes(outcome)))) throw new Error(`Catálogo de telemetria: resultados inválidos em "${operation.name}"`)
        if (byName.has(operation.name)) throw new Error(`Catálogo de telemetria: operação repetida "${operation.name}"`)
        byName.set(operation.name, operation)
    }
    return { operations, names: [...byName.keys()] as Ops[number]["name"][], get: (name) => byName.get(name) }
}

/**
 * Percentil estimado pelas faixas (não cumulativas, a última é a sem limite): devolve o limite superior da faixa, em
 * segundos. `null` sem medições; `Infinity` acima da última faixa.
 */
export function bucketQuantile(buckets: readonly number[], quantile: number): number | null {
    const total = buckets.reduce((sum, value) => sum + value, 0)
    if (total === 0) return null
    let seen = 0
    for (let index = 0; index < buckets.length; index++) {
        seen += buckets[index]
        if (seen >= total * quantile) return TELEMETRY_BUCKETS[index] ?? Number.POSITIVE_INFINITY
    }
    return Number.POSITIVE_INFINITY
}

/** Índice da faixa de uma duração (o último índice é "acima de todas"). */
export function bucketIndex(seconds: number): number {
    const index = TELEMETRY_BUCKETS.findIndex((limit) => seconds <= limit)
    return index === -1 ? TELEMETRY_BUCKETS.length : index
}
