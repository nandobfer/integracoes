import { beforeEach, describe, expect, it } from 'vitest'
import {
  budgetedSearchResult,
  cachedSchema,
  clearSchemaCache,
  dynamicToolsPromptBlock,
  OVER_BUDGET,
  SCHEMA_IN_PARTS,
  SCHEMA_MAX_PARTS,
  SCHEMA_UNREADABLE,
  schemaByNameResult,
  schemaParts,
  SEARCH_OUTPUT_HARD_LIMIT,
  withReadableParts,
} from '@nandobfer/integracoes/modules/integrations/ia/ai/dynamic-tools/index'

/** Orçamento da busca, esquema em partes, bloco do prompt e cache de esquemas (núcleo genérico, OPE-267). */

const hit = (nome: string, esquema: Record<string, unknown>) => ({ nome, titulo: 'T', resumo: 'R', risco: 'read', esquema })
const bigProps = (count: number, size: number) => ({ type: 'object', properties: Object.fromEntries(Array.from({ length: count }, (_, index) => [`campo${index}`, { type: 'string', description: 'd'.repeat(size) }])), required: ['campo0', `campo${count - 1}`] })

describe('orçamento da busca', () => {
  it('um resultado sozinho acima do orçamento da lista, mas dentro do teto real, vem inteiro', () => {
    const esquema = bigProps(1, 26_000)
    const result = budgetedSearchResult([hit('grande', esquema), hit('outra', { type: 'object' })])
    expect(result.encontradas[0]!.esquema).toEqual(esquema)
    expect(result.encontradas.map((item) => item.nome)).toEqual(['grande'])
    expect(result.aviso).toBe(OVER_BUDGET)
    expect(JSON.stringify(result).length).toBeLessThanOrEqual(SEARCH_OUTPUT_HARD_LIMIT)
  })

  it('esquema maior que o teto vai sem esquema, com o aviso de ler por partes; nunca corta o JSON', () => {
    const result = budgetedSearchResult([hit('enorme', bigProps(20, 3_000))])
    expect(result.encontradas[0]!.esquema).toBeNull()
    expect(result.encontradas[0]!.aviso).toBe(SCHEMA_IN_PARTS)
    expect(() => JSON.parse(JSON.stringify(result))).not.toThrow()
  })

  it('sem resultados: avisa que nada foi encontrado', () => {
    expect(budgetedSearchResult([]).aviso).toMatch(/Nada encontrado/)
  })
})

describe('esquema em partes', () => {
  it('cada parte é um esquema válido, dentro do limite, e juntas têm todas as propriedades e os obrigatórios', () => {
    const schema = bigProps(30, 2_000)
    const parts = schemaParts(schema)
    expect(parts.length).toBeGreaterThan(1)
    for (const part of parts) expect(JSON.stringify(part).length).toBeLessThanOrEqual(24_000)
    const merged = Object.assign({}, ...parts.map((part) => part.properties))
    expect(Object.keys(merged)).toHaveLength(30)
    expect(parts.flatMap((part) => (part.required as string[] | undefined) ?? [])).toEqual(['campo0', 'campo29'])
  })

  it('propriedade sozinha maior que a parte: trechos que reconstituem o JSON original', () => {
    const schema = bigProps(1, 60_000)
    const parts = schemaParts(schema)
    expect(JSON.parse(parts.map((part) => part.trecho as string).join(''))).toEqual(schema)
  })

  it('leitura pelo nome: parte pedida com o total e o aviso; a última diz que é a última', () => {
    const schema = bigProps(30, 2_000)
    const entry = { nome: 'x', titulo: 'T', resumo: 'R', risco: 'read' }
    const first = schemaByNameResult(entry, schema, 1)
    expect(first.encontradas[0]!.parte).toBe(1)
    const total = first.encontradas[0]!.totalPartes!
    expect(schemaByNameResult(entry, schema, total).aviso).toMatch(/última/)
    expect(JSON.stringify(first).length).toBeLessThanOrEqual(SEARCH_OUTPUT_HARD_LIMIT)
  })

  it('esquema que passaria do máximo de partes não é anunciado como legível', () => {
    const schema = bigProps(SCHEMA_MAX_PARTS * 2, 22_000)
    const result = withReadableParts(budgetedSearchResult([hit('gigante', schema)]), () => schema)
    expect(result.encontradas[0]!.aviso).toBe(SCHEMA_UNREADABLE)
  })
})

describe('bloco do prompt e cache de esquemas', () => {
  beforeEach(() => clearSchemaCache())

  it('lista só os domínios com ferramentas, na ordem recebida, sem nomes de ferramentas', () => {
    const block = dynamicToolsPromptBlock({ domains: [{ id: 'b', label: 'B', summary: 'sb', count: 2 }, { id: 'a', label: 'A', summary: 'sa', count: 0 }, { id: 'c', label: 'C', summary: 'sc', count: 1 }], coreDescription: 'núcleo', searchTool: 'buscar', executeTool: 'executar' })
    expect(block).toContain('- b — B: sb (2)\n- c — C: sc (1)')
    expect(block).not.toContain('- a —')
  })

  it('converte uma vez por chave e tenta de novo depois de falha', () => {
    let calls = 0
    const convert = () => ({ n: ++calls })
    expect(cachedSchema('k', convert)).toEqual({ n: 1 })
    expect(cachedSchema('k', convert)).toEqual({ n: 1 })
    expect(() => cachedSchema('f', () => { throw new Error('x') })).toThrow()
    expect(cachedSchema('f', convert)).toEqual({ n: 2 })
  })
})
