import { describe, expect, it } from 'vitest'
import {
  addableSectionTypes,
  applyLandingOps,
  applyWithInverse,
  blockAllowedIn,
  countSessionBlocks,
  diffLandingDocuments,
  duplicateLandingBlock,
  formatLandingDiff,
  landingDocumentClasses,
  landingDocumentSchemas,
  landingDocumentWarnings,
  landingDraftPatchSchema,
  landingOpSchema,
  landingOpTargets,
  LandingOpError,
  LANDING_NO_SESSION_WARNING,
  type LandingOp,
} from '@nandobfer/integracoes/modules/integrations/landing'
import { factory, testModel } from './fixtures'

/** Documento por blocos da Landing Page: schema com as regras da página, operações (e o desfazer), resumo e classes. */

const schemas = () => landingDocumentSchemas(testModel())
const messages = (value: unknown) => {
  const parsed = schemas().document.safeParse(value)
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)
}

describe('schema do documento', () => {
  it('o conteúdo de fábrica é válido e passa sem mudar (sem defaults)', () => {
    const doc = factory()
    expect(schemas().document.parse(doc)).toEqual(doc)
  })

  it('recusa campo desconhecido, token fora da escala e cor fora da paleta', () => {
    const extra = factory() as unknown as { secoes: { blocos: { conteudo: Record<string, unknown> }[] }[] }
    extra.secoes[1].blocos[0].conteudo.cor = 'vermelho'
    expect(messages(extra).length).toBeGreaterThan(0)
    const spacing = factory()
    spacing.secoes[1].espacamento.topo.base = '999'
    expect(messages(spacing)).toContain('Use um passo da escala de espaçamento')
    const color = factory()
    color.secoes[1].blocos[0].estilo.cor = '#ff0000'
    expect(messages(color)).toContain('Escolha uma cor da paleta do tema')
  })

  it('seções obrigatórias, posição fixa, únicas e escondidas', () => {
    const noFooter = factory()
    noFooter.secoes.pop()
    expect(messages(noFooter)).toContain('A seção "Rodapé" é obrigatória')
    const moved = factory()
    moved.secoes.reverse()
    expect(messages(moved)).toEqual(expect.arrayContaining(['A seção "Topo" fica sempre no começo da página', 'A seção "Rodapé" fica sempre no fim da página']))
    const hidden = factory()
    hidden.secoes[1].visivel = false
    expect(messages(hidden)).toContain('A seção "Início" não pode ser escondida')
    const twice = factory()
    twice.secoes.splice(2, 0, { ...structuredClone(twice.secoes[2]), id: 'recursos-2', blocos: [] })
    expect(messages(twice)).toContain('A seção "Recursos" só pode aparecer uma vez')
  })

  it('bloco que não cabe na seção, ids repetidos e nome no menu obrigatório', () => {
    const wrong = factory()
    wrong.secoes[1].blocos.push({ ...structuredClone(wrong.secoes[0].blocos[0]), id: 'logo-2' })
    expect(messages(wrong)).toContain('O bloco "Logo" não cabe na seção "Início"')
    const dup = factory()
    dup.secoes[1].blocos[1].id = 'inicio-titulo'
    expect(messages(dup)).toContain('Bloco repetido')
    const menu = factory()
    menu.secoes[2].rotuloMenu = null
    expect(messages(menu)).toContain('Informe o nome da seção "Recursos" no menu')
  })

  it('versão gravada no formato antigo é migrada pelo kit; não reconhecida é recusada', () => {
    const migrated = schemas().storedDocument.parse({ titulo: 'Antigo' })
    expect(migrated.secoes[1].blocos[0].conteudo).toEqual({ texto: 'Antigo', nivel: 'h2' })
    expect(schemas().storedDocument.safeParse({ outra: 1 }).success).toBe(false)
  })

  it('blocos aceitos: logo só no topo e no rodapé; biblioteca na seção livre', () => {
    const model = testModel()
    expect(blockAllowedIn(model, 'topo', 'logo')).toBe(true)
    expect(blockAllowedIn(model, 'livre', 'logo')).toBe(false)
    expect(blockAllowedIn(model, 'livre', 'slot')).toBe(true)
    expect(blockAllowedIn(model, 'rodape', 'cartoes')).toBe(false)
  })
})

describe('operações', () => {
  const doc = factory()

  it('muda um campo de item de lista pelo id e não altera o original', () => {
    const next = applyLandingOps(doc, [{ op: 'set-field', bloco: 'recursos-cartoes', campo: 'itens.#c1.titulo', valor: 'Novo' }])
    expect((next.secoes[2].blocos[0].conteudo.itens as { titulo: string }[])[0].titulo).toBe('Novo')
    expect((doc.secoes[2].blocos[0].conteudo.itens as { titulo: string }[])[0].titulo).toBe('Um')
  })

  it('elemento removido por outra pessoa: mensagem clara', () => {
    expect(() => applyLandingOps(doc, [{ op: 'set-field', bloco: 'nao-existe', campo: 'texto', valor: 'x' }])).toThrow(LandingOpError)
    expect(() => applyLandingOps(doc, [{ op: 'set-field', bloco: 'inicio-texto', campo: 'inexistente', valor: 'x' }])).toThrow('Campo inválido')
  })

  it('cada operação tem a inversa: aplicar e desfazer volta ao documento original', () => {
    const block = duplicateLandingBlock(doc.secoes[1].blocos[1])
    const ops: LandingOp[] = [
      { op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Mudou' },
      { op: 'set-style', bloco: 'inicio-titulo', campo: 'cor', valor: 'primary' },
      { op: 'set-block-spacing', bloco: 'inicio-texto', campo: 'antes', valor: { base: '400', lg: '800' } },
      { op: 'set-section', secao: 'recursos', campo: 'layout.modo', valor: 'grade' },
      { op: 'set-seo', campo: 'titulo', valor: 'Outro' },
      { op: 'insert-block', secao: 'inicio', indice: 1, bloco: block as unknown as Record<string, unknown> },
      { op: 'move-block', bloco: 'inicio-texto', secao: 'inicio', indice: 0 },
      { op: 'remove-block', bloco: 'recursos-cartoes' },
      { op: 'move-section', secao: 'recursos', indice: 1 },
      { op: 'remove-section', secao: 'recursos' },
    ]
    const { doc: after, inverse } = applyWithInverse(doc, ops)
    expect(after).not.toEqual(doc)
    expect(applyLandingOps(after, inverse)).toEqual(doc)
  })

  it('o schema da operação é estrito e sem defaults: só o campo enviado chega', () => {
    const op = { op: 'set-style', bloco: 'inicio-titulo', campo: 'cor', valor: 'primary' }
    expect(landingOpSchema.parse(op)).toEqual(op)
    expect(landingOpSchema.safeParse({ ...op, extra: 1 }).success).toBe(false)
    const patch = { revisao: 1, clientId: 'cliente-1', ops: [op], confirmar: false }
    expect(landingDraftPatchSchema.parse(patch)).toEqual(patch)
    expect(landingDraftPatchSchema.safeParse({ revisao: 1, clientId: 'cliente-1', ops: [op] }).success).toBe(false)
  })

  it('alvos: mover ou remover seção atinge todos os blocos dela', () => {
    expect(landingOpTargets(doc, { op: 'remove-section', secao: 'inicio' }).blocks).toEqual(['inicio-titulo', 'inicio-texto'])
    expect(landingOpTargets(doc, { op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: '' }).blocks).toEqual(['inicio-texto'])
  })
})

describe('resumo, avisos e classes', () => {
  it('resume o que muda e conta os slots', () => {
    const draft = applyLandingOps(factory(), [
      { op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Mudou' },
      { op: 'insert-block', secao: 'inicio', indice: 2, bloco: { id: 'slot-1', tipo: 'slot', origem: 'pessoa', conteudo: { nome: 'Faixa', html: '<p class="text-primary">x</p>' }, estilo: factory().secoes[1].blocos[0].estilo, espacamento: { antes: { base: null, lg: null }, depois: { base: null, lg: null } }, colunas: { base: null, lg: null } } },
      { op: 'remove-section', secao: 'recursos' },
    ])
    const diff = diffLandingDocuments(factory(), draft)
    expect(formatLandingDiff(diff)).toBe('1 seção alterada, 1 seção removida, 1 elemento novo, 1 elemento removido, 1 slot')
    expect(formatLandingDiff(diffLandingDocuments(factory(), factory()))).toBe('Sem alterações')
  })

  it('sem botão de sessão visível: aviso de que a página fica sem login', () => {
    const doc = applyLandingOps(factory(), [{ op: 'remove-block', bloco: 'topo-botoes' }])
    expect(countSessionBlocks(testModel(), doc)).toBe(0)
    expect(landingDocumentWarnings(testModel(), doc)).toEqual([LANDING_NO_SESSION_WARNING])
    expect(landingDocumentWarnings(testModel(), factory())).toEqual([])
  })

  it('classes do documento: tokens de espaçamento, estilo e as dos slots', () => {
    const doc = factory()
    doc.secoes[1].espacamento.topo = { base: '400', lg: '800' }
    doc.secoes[1].espacamento.gap = { base: '150', lg: null }
    doc.secoes[1].blocos[0].estilo.cor = 'primary'
    doc.secoes[1].blocos[0].estilo.tamanho = { base: '3xl', lg: '5xl' }
    doc.secoes[1].blocos.push({ ...structuredClone(doc.secoes[1].blocos[1]), id: 'slot', tipo: 'slot', conteudo: { nome: 's', html: '<div class="grid gap-150 md:grid-cols-2"><p class=\'italic\'>x</p></div>' } })
    const classes = landingDocumentClasses(doc)
    expect(classes.all).toEqual(expect.arrayContaining(['pt-400', 'lg:pt-800', 'text-primary', 'text-3xl', 'lg:text-5xl', 'mt-150', 'grid', 'md:grid-cols-2', 'italic']))
    expect(classes.slots).toEqual(['gap-150', 'grid', 'italic', 'md:grid-cols-2'])
    // Classes fixas do renderizador já estão no CSS do app: não entram nos tokens gerados.
    expect(classes.tokens).toEqual(expect.arrayContaining(['pt-400', 'lg:pt-800', 'mt-150']))
    expect(classes.tokens).not.toContain('flex')
    expect(classes.tokens).not.toContain('w-full')
  })

  it('seções que podem ser readicionadas: as únicas ausentes e a livre', () => {
    const doc = applyLandingOps(factory(), [{ op: 'remove-section', secao: 'recursos' }])
    expect(addableSectionTypes(testModel(), doc)).toEqual(['recursos', 'livre'])
    expect(addableSectionTypes(testModel(), factory())).toEqual(['livre'])
  })
})
