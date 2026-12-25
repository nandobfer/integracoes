/**
 * Catálogo de telemetria: as únicas operações que o app pode medir. Módulo puro, sem React, Mongoose nem a central
 * de integrações. Nome, resultado e tipo de erro são fechados: nada digitado, nenhum id e nenhum caminho viram dado.
 */
export const TELEMETRY_SIDES = ["browser", "server"];
export const TELEMETRY_OUTCOMES = ["ok", "error", "cancelled"];
export const TELEMETRY_ERROR_TYPES = ["validation", "unauthorized", "not_found", "conflict", "rate_limited", "timeout", "network", "server", "unknown"];
export const TELEMETRY_ENVIRONMENTS = ["production", "preview", "development"];
/** Limites superiores (segundos) das faixas do histograma, comuns ao Prometheus e aos resumos por hora. */
export const TELEMETRY_BUCKETS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30];
/** Histograma comum das operações do catálogo (a contagem dele dá o total). */
export const TELEMETRY_OPERATION_METRIC = "app_operation_duration_seconds";
/**
 * Operações do navegador pela idade da versão da página (`release_age`): `0` é a do servidor, `1` a anterior a ela, até
 * `TELEMETRY_RELEASE_AGES`; o resto é `other`. O histórico de deploys do app traduz a idade em build, que não vira label.
 */
export const TELEMETRY_RELEASE_METRIC = "app_operation_release_total";
export const TELEMETRY_RELEASE_AGES = 5;
export const telemetryOutcomesOf = (operation) => operation.outcomes ?? TELEMETRY_OUTCOMES;
const OPERATION_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,3}$/;
const SLUG = /^[a-z][a-z0-9_]{0,49}$/;
const MAX_OPERATIONS = 100;
/** Valida e congela o catálogo. Nome fora do formato ou repetido falha na carga do app, não em produção. */
export function defineTelemetryCatalog(operations) {
    if (operations.length > MAX_OPERATIONS)
        throw new Error(`Catálogo de telemetria: no máximo ${MAX_OPERATIONS} operações`);
    const byName = new Map();
    for (const operation of operations) {
        if (!OPERATION_NAME.test(operation.name) || operation.name.length > 80)
            throw new Error(`Catálogo de telemetria: nome inválido "${operation.name}"`);
        if (!SLUG.test(operation.feature))
            throw new Error(`Catálogo de telemetria: área inválida em "${operation.name}"`);
        if (operation.event !== undefined && !SLUG.test(operation.event))
            throw new Error(`Catálogo de telemetria: evento inválido em "${operation.name}"`);
        const { outcomes } = operation;
        if (outcomes && (outcomes.length === 0 || new Set(outcomes).size !== outcomes.length || outcomes.some((outcome) => !TELEMETRY_OUTCOMES.includes(outcome))))
            throw new Error(`Catálogo de telemetria: resultados inválidos em "${operation.name}"`);
        if (byName.has(operation.name))
            throw new Error(`Catálogo de telemetria: operação repetida "${operation.name}"`);
        byName.set(operation.name, operation);
    }
    return { operations, names: [...byName.keys()], get: (name) => byName.get(name) };
}
/**
 * Percentil estimado pelas faixas (não cumulativas, a última é a sem limite): devolve o limite superior da faixa, em
 * segundos. `null` sem medições; `Infinity` acima da última faixa.
 */
export function bucketQuantile(buckets, quantile) {
    const total = buckets.reduce((sum, value) => sum + value, 0);
    if (total === 0)
        return null;
    let seen = 0;
    for (let index = 0; index < buckets.length; index++) {
        seen += buckets[index];
        if (seen >= total * quantile)
            return TELEMETRY_BUCKETS[index] ?? Number.POSITIVE_INFINITY;
    }
    return Number.POSITIVE_INFINITY;
}
/** Índice da faixa de uma duração (o último índice é "acima de todas"). */
export function bucketIndex(seconds) {
    const index = TELEMETRY_BUCKETS.findIndex((limit) => seconds <= limit);
    return index === -1 ? TELEMETRY_BUCKETS.length : index;
}
