/**
 * Resposta da busca dentro de um orçamento de caracteres e leitura de esquemas grandes por partes. Puro: quem adota
 * escolhe os tetos (o orçamento da lista e o teto real, abaixo do corte de saída das ferramentas do agente).
 */

/** Orçamento padrão da lista de resultados (caracteres do JSON). */
export const SEARCH_OUTPUT_BUDGET = 24_000
/** Teto real padrão da resposta: abaixo de um corte de saída de 30 mil caracteres, com folga. */
export const SEARCH_OUTPUT_HARD_LIMIT = 29_000
/** Máximo de resultados devolvidos pela busca. */
export const DYNAMIC_SEARCH_LIMIT = 6
/**
 * Máximo de partes que a leitura de um esquema anuncia: o MESMO teto do `parte` aceito pela busca, para nunca orientar
 * a ler uma parte que o próprio contrato recusa. Esquema que precisaria de mais partes não é anunciado.
 */
export const SCHEMA_MAX_PARTS = 100

export const SCHEMA_IN_PARTS = "esquema grande demais para vir junto: chame ferramentas_buscar com { nome } (e depois { nome, parte }) para ler o esquema por partes."
export const OVER_BUDGET = "Mais ferramentas casaram, mas ficaram de fora pelo tamanho dos esquemas: refine a consulta, informe o domínio ou busque pelo nome."
export const SCHEMA_UNREADABLE = "O esquema desta ferramenta é grande demais para ser lido aqui; não dá para usá-la por este caminho."
export const NOTHING_FOUND = "Nada encontrado com esses termos. Tente outras palavras ou outro domínio."
export const SCHEMA_NOT_READ = "O esquema desta ferramenta não pôde ser lido agora."

/** Um resultado da busca como vai ao modelo. */
export interface DynamicSearchResultHit {
    nome: string
    titulo: string
    resumo: string
    risco: string
    esquema: Record<string, unknown> | null
    aviso?: string
    parte?: number
    totalPartes?: number
}

export interface DynamicSearchResult {
    encontradas: DynamicSearchResultHit[]
    aviso?: string
}

/**
 * Monta a resposta da busca dentro do orçamento ANTES de serializar (o corte de saída das ferramentas quebraria o JSON
 * no meio de um esquema). O 1º resultado vem inteiro sempre que couber no teto real (`hard`); os seguintes entram
 * inteiros, na ordem, enquanto couberem no orçamento da lista (`soft`). Esquema que nem sozinho cabe no teto entra sem o
 * esquema, com o aviso de ler por partes (`nome`/`parte`); os que não cabem mais saem e a resposta avisa.
 */
export function budgetedSearchResult(hits: readonly DynamicSearchResultHit[], soft = SEARCH_OUTPUT_BUDGET, hard = SEARCH_OUTPUT_HARD_LIMIT): DynamicSearchResult {
    const encontradas: DynamicSearchResultHit[] = []
    const reserve = JSON.stringify({ encontradas: [], aviso: OVER_BUDGET }).length
    let used = reserve
    let dropped = false
    for (const hit of hits) {
        const limit = encontradas.length === 0 ? hard : soft
        const full = JSON.stringify(hit).length + 1
        const entry = reserve + full <= hard ? hit : { ...hit, esquema: null, aviso: SCHEMA_IN_PARTS }
        const size = entry === hit ? full : JSON.stringify(entry).length + 1
        if (used + size > limit) {
            dropped = true
            continue
        }
        encontradas.push(entry)
        used += size
    }
    if (encontradas.length === 0 && !dropped) return { encontradas, aviso: NOTHING_FOUND }
    return { encontradas, ...(dropped ? { aviso: OVER_BUDGET } : {}) }
}

/**
 * Esquema em partes, cada uma um JSON Schema válido: as propriedades divididas em ordem para caber em `budget`, com o
 * `required` de cada parte restrito às suas propriedades. Esquema sem `properties`, ou cujos campos comuns (tudo fora
 * de `properties`/`required`, ex.: um `additionalProperties` grande) já não cabem numa parte, vira trechos do texto
 * JSON, na ordem. Custo LINEAR no tamanho do esquema: os campos comuns e cada propriedade são medidos uma vez só.
 * Com `maxParts`, para de dividir assim que passar dele (a busca só precisa saber se cabe).
 */
export function schemaParts(schema: Record<string, unknown>, budget = SEARCH_OUTPUT_BUDGET, maxParts = Infinity): Array<Record<string, unknown>> {
    const limit = budget - 500
    const properties = schema.properties && typeof schema.properties === "object" ? (schema.properties as Record<string, unknown>) : null
    if (!properties || Object.keys(properties).length === 0) return textParts(schema, limit, maxParts)
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : []
    const rest = Object.fromEntries(Object.entries(schema).filter(([key]) => key !== "properties" && key !== "required"))
    const base = JSON.stringify({ ...rest, properties: {}, required: [] }).length
    if (base >= limit) return textParts(schema, limit, maxParts)
    const requiredSet = new Set(required)
    const pageOf = (names: string[]) => ({ ...rest, properties: Object.fromEntries(names.map((name) => [name, properties[name]])), ...(names.some((name) => requiredSet.has(name)) ? { required: required.filter((name) => names.includes(name)) } : {}) })
    const names = Object.keys(properties)
    const entries = names.map((name) => JSON.stringify(name).length + JSON.stringify(properties[name] ?? null).length + 2 + (requiredSet.has(name) ? JSON.stringify(name).length + 1 : 0))
    // Uma propriedade sozinha maior que a parte: o esquema inteiro vai em trechos do texto JSON, reconstituíveis.
    if (entries.some((entry) => base + entry > limit)) return textParts(schema, limit, maxParts)
    const pages: string[][] = []
    let current: string[] = []
    let size = base
    for (const [index, name] of names.entries()) {
        const entry = entries[index]!
        if (current.length && size + entry > limit) {
            pages.push(current)
            if (pages.length > maxParts) return pages.map(pageOf)
            current = []
            size = base
        }
        current.push(name)
        size += entry
    }
    if (current.length) pages.push(current)
    return pages.map(pageOf)
}

/**
 * Trechos do texto JSON do esquema, na ordem (juntos, `JSON.parse` devolve o esquema). Cada trecho é medido já
 * serializado (as aspas escapadas contam), para a parte nunca passar de `limit`. Para depois de `maxParts` + 1.
 */
function textParts(schema: Record<string, unknown>, limit: number, maxParts = Infinity): Array<Record<string, unknown>> {
    const text = JSON.stringify(schema)
    const parts: Array<Record<string, unknown>> = []
    let offset = 0
    while (offset < text.length && parts.length <= maxParts) {
        let size = Math.min(limit, text.length - offset)
        while (size > 1 && JSON.stringify({ trecho: text.slice(offset, offset + size) }).length > limit) size = Math.floor(size * 0.8)
        parts.push({ trecho: text.slice(offset, offset + size) })
        offset += size
    }
    return parts
}

/**
 * Leitura do esquema de UMA ferramenta pelo nome: inteiro se couber no teto real, senão a parte pedida (1-based), com o
 * aviso de como juntar as partes. Nunca devolve algo maior que `hard`.
 */
export function schemaByNameResult(entry: Omit<DynamicSearchResultHit, "esquema" | "aviso" | "parte" | "totalPartes">, esquema: Record<string, unknown>, part: number, soft = SEARCH_OUTPUT_BUDGET, hard = SEARCH_OUTPUT_HARD_LIMIT): DynamicSearchResult {
    const whole = budgetedSearchResult([{ ...entry, esquema }], soft, hard)
    if (whole.encontradas[0]?.esquema) return whole
    const parts = schemaParts(esquema, soft)
    if (parts.length === 0) return { encontradas: [], aviso: SCHEMA_NOT_READ }
    if (parts.length > SCHEMA_MAX_PARTS) return { encontradas: [], aviso: SCHEMA_UNREADABLE }
    const index = Math.min(Math.max(part, 1), parts.length)
    const inText = "trecho" in parts[0]!
    const how = inText ? "junte os trechos de todas as partes, na ordem, para ter o JSON do esquema" : "os obrigatórios de cada parte estão em required"
    const aviso = index < parts.length ? `Esquema em ${parts.length} partes: esta é a ${index}. Leia as outras com { nome, parte } antes de executar; ${how}.` : `Esquema em ${parts.length} partes: esta é a última; ${how}.`
    const result = { encontradas: [{ ...entry, esquema: parts[index - 1]!, parte: index, totalPartes: parts.length }], aviso }
    return JSON.stringify(result).length <= hard ? result : { encontradas: [], aviso: SCHEMA_NOT_READ }
}

/**
 * Ajuste final da lista da busca: só anuncia "ler por partes" quando o esquema cabe no máximo de partes aceito pelo
 * `parte`; senão troca o aviso pelo de esquema ilegível.
 */
export function withReadableParts(result: DynamicSearchResult, schemaOf: (name: string) => Record<string, unknown> | null, soft = SEARCH_OUTPUT_BUDGET): DynamicSearchResult {
    const encontradas = result.encontradas.map((hit) => {
        if (hit.esquema !== null || hit.aviso !== SCHEMA_IN_PARTS) return hit
        const schema = schemaOf(hit.nome)
        return schema && schemaParts(schema, soft, SCHEMA_MAX_PARTS).length > SCHEMA_MAX_PARTS ? { ...hit, aviso: SCHEMA_UNREADABLE } : hit
    })
    return { ...result, encontradas }
}
