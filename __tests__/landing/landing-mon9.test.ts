import { describe, expect, it } from 'vitest'
import {
  addableSectionTypes,
  applyLandingOps,
  diffLandingDocuments,
  formatLandingDiff,
  invertLandingOp,
  landingDocumentClasses,
  landingDocumentProblems,
  landingDocumentSchemas,
  landingDocumentWarnings,
  landingOpsSchema,
  landingVisibleHref,
  normalizeLandingDocument,
  sectionInsertIndex,
  type LandingDocument,
  type LandingOp,
} from '@nandobfer/integracoes/modules/integrations/landing'
import { landingEditorGuide } from '@nandobfer/integracoes/modules/integrations/landing/mcp'
import { describeLandingOps } from '@nandobfer/integracoes/modules/integrations/landing/server/history'
import { dropCandidates, ghostTop, moveIndex, nearestDrop } from '@nandobfer/integracoes/modules/integrations/landing/react/editor/drag'
import { nearestSize } from '@nandobfer/integracoes/modules/integrations/landing/react/editor/snap'
import { factory, motionModel, testModel } from './fixtures'

/**
 * MON-9: normalização de documentos gravados, blocos únicos, regras e avisos do kit, tamanhos por token, menu como
 * lista (âncoras e destino visível), seções de posição fixa readicionáveis, movimento editável (catálogo, operação,
 * regras, diff) e as contas do arraste e do redimensionar. Sem os recursos no kit, nada muda (Zaturno).
 */

const model = () => motionModel()
const doc = (): LandingDocument => structuredClone(model().fabrica)
const parse = (value: unknown) => landingDocumentSchemas(model()).document.safeParse(value)
const messages = (value: LandingDocument) => landingDocumentProblems(model(), value).map((problem) => problem.message)

describe('normalização de documentos gravados', () => {
  it('completa logo, imagem, botões e cartões gravados antes e põe o menu do kit; é idempotente', () => {
    const stored = factory()
    stored.secoes[1].blocos.push({ ...stored.secoes[1].blocos[0], id: 'inicio-imagem', tipo: 'imagem', conteudo: { src: 'https://exemplo.com/a.png', alt: 'Foto', legenda: '' } })
    const once = normalizeLandingDocument(model(), stored) as LandingDocument
    expect(once.secoes[0].blocos.map((block) => block.tipo)).toEqual(['logo', 'menu', 'botoes-sessao'])
    expect(once.secoes[0].blocos[0].conteudo).toEqual({ altura: { base: null, lg: null } })
    expect(once.secoes[0].blocos[2].conteudo.tamanho).toBeNull()
    expect(once.secoes[1].blocos[2].conteudo).toMatchObject({ largura: { base: null, lg: null }, alinhamento: null })
    expect(once.secoes[2].blocos[0].conteudo.tamanhoIcone).toEqual({ base: null, lg: null })
    expect(normalizeLandingDocument(model(), once)).toEqual(once)
    expect(landingDocumentSchemas(model()).storedDocument.safeParse(stored).success).toBe(true)
    // O original não muda (cópia).
    expect(stored.secoes[0].blocos).toHaveLength(2)
  })

  it('sem normalizar no kit, o documento gravado passa como está (kit antigo)', () => {
    const stored = factory()
    expect(normalizeLandingDocument(testModel(), stored)).toEqual(stored)
    expect(landingDocumentSchemas(testModel()).storedDocument.safeParse(stored).success).toBe(true)
  })
})

describe('regras do kit, blocos únicos e avisos', () => {
  it('bloco único repetido é recusado; problemas e avisos do kit aparecem', () => {
    const value = doc()
    const menu = value.secoes[0].blocos.find((block) => block.tipo === 'menu')!
    value.secoes[0].blocos.push({ ...structuredClone(menu), id: 'outro-menu' })
    expect(messages(value)).toContain('O elemento "Menu" só pode aparecer uma vez na página')
    const titled = doc()
    titled.seo.titulo = 'proibido'
    expect(messages(titled)).toContain('Título proibido pelo kit')
    const noFooter = doc()
    noFooter.secoes.pop()
    expect(landingDocumentWarnings(model(), noFooter)).toContain('A página fica sem rodapé.')
  })

  it('com menu no kit, seção com menu não exige nome; sem menu no kit, continua exigindo', () => {
    const value = doc()
    value.secoes[2].rotuloMenu = null
    expect(messages(value)).not.toContain('Informe o nome da seção "Recursos" no menu')
    const old = structuredClone(testModel().fabrica)
    old.secoes[2].rotuloMenu = null
    expect(landingDocumentProblems(testModel(), old).map((problem) => problem.message)).toContain('Informe o nome da seção "Recursos" no menu')
  })

  it('tamanho fora dos passos é recusado pelo schema', () => {
    const value = doc()
    value.secoes[0].blocos[0].conteudo = { altura: { base: '999', lg: null } }
    expect(parse(value).success).toBe(false)
  })
})

describe('tamanhos, destino e seções', () => {
  it('classes dos campos de tamanho entram no CSS da versão', () => {
    const value = applyLandingOps(doc(), [{ op: 'set-field', bloco: 'topo-logo', campo: 'altura', valor: { base: '300', lg: '600' } }])
    const { tokens } = landingDocumentClasses(value, model())
    expect(tokens).toEqual(expect.arrayContaining(['h-300', 'lg:h-600']))
    // Sem o kit, o compilador não conhece os campos (nada inventado).
    expect(landingDocumentClasses(value).tokens).not.toContain('h-300')
  })

  it('destino visível: âncora para seção escondida ou inexistente não aparece; endereços sempre aparecem', () => {
    const value = doc()
    expect(landingVisibleHref(value, '#recursos')).toBe(true)
    value.secoes[2].visivel = false
    expect(landingVisibleHref(value, '#recursos')).toBe(false)
    expect(landingVisibleHref(value, '#nao-existe')).toBe(false)
    expect(landingVisibleHref(value, '#')).toBe(true)
    expect(landingVisibleHref(value, '/termos')).toBe(true)
  })

  it('topo e rodapé que saíram podem voltar e entram na posição fixa', () => {
    const value = doc()
    value.secoes.shift()
    value.secoes.pop()
    expect(addableSectionTypes(model(), value)).toEqual(expect.arrayContaining(['topo', 'rodape', 'livre']))
    expect(sectionInsertIndex(model(), value, 'topo', 3)).toBe(0)
    expect(sectionInsertIndex(model(), value, 'rodape', 0)).toBe(value.secoes.length)
    const full = doc()
    expect(addableSectionTypes(model(), full)).not.toContain('topo')
    // Seção livre não passa à frente do topo nem depois do rodapé.
    expect(sectionInsertIndex(model(), full, 'livre', 0)).toBe(1)
    expect(sectionInsertIndex(model(), full, 'livre', 99)).toBe(full.secoes.length - 1)
  })
})

describe('movimento editável', () => {
  const motion = (op: Omit<Extract<LandingOp, { op: 'set-motion' }>, 'op'>): LandingOp => ({ op: 'set-motion', ...op })

  it('set-motion em página, seção e bloco; o desfazer volta ao padrão; o schema aceita', () => {
    const before = doc()
    const ops = [
      motion({ alvo: 'pagina', campo: 'ativo', valor: false }),
      motion({ alvo: 'secao', id: 'inicio', campo: 'sequencia', valor: 'juntos' }),
      motion({ alvo: 'bloco', id: 'recursos-cartoes', campo: 'interacao', valor: 'borda' }),
    ]
    const after = applyLandingOps(before, ops)
    expect(after.movimento).toEqual({ ativo: false, rolagemSuave: null })
    expect(after.secoes[1].movimento).toMatchObject({ sequencia: 'juntos', gatilho: null })
    expect(after.secoes[2].blocos[0].movimento).toMatchObject({ interacao: 'borda', entrada: null })
    expect(parse(after).success).toBe(true)
    const inverse = invertLandingOp(before, ops[1])
    expect(inverse).toMatchObject({ op: 'set-motion', alvo: 'secao', id: 'inicio', campo: 'sequencia', valor: null })
    expect(describeLandingOps(model(), before, ops)).toContain('Mudou as animações da página')
  })

  it('campo de outro alvo, valor fora do catálogo e efeito que não cabe no bloco são recusados', () => {
    expect(() => applyLandingOps(doc(), [motion({ alvo: 'pagina', campo: 'entrada', valor: 'subir' })])).toThrow('Campo de movimento inválido')
    // O formato da operação (MCP e API) recusa alvo e campo inventados antes de aplicar.
    expect(landingOpsSchema.safeParse([{ op: 'set-motion', alvo: 'rodape', campo: 'entrada', valor: 'subir' }]).success).toBe(false)
    expect(landingOpsSchema.safeParse([{ op: 'set-motion', alvo: 'bloco', id: 'x1', campo: 'pulo', valor: 'subir' }]).success).toBe(false)
    expect(parse(applyLandingOps(doc(), [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'entrada', valor: 'pular' })])).success).toBe(false)
    expect(parse(applyLandingOps(doc(), [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'duracao', valor: '2000' })])).success).toBe(false)
    expect(parse(applyLandingOps(doc(), [motion({ alvo: 'secao', id: 'inicio', campo: 'intervalo', valor: '5' })])).success).toBe(false)
    const wrongEffect = applyLandingOps(doc(), [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'entrada', valor: 'desenhar' })])
    expect(messages(wrongEffect)).toContain('O efeito escolhido não cabe no elemento "Título"')
    const hover = applyLandingOps(doc(), [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'interacao', valor: 'borda' })])
    expect(messages(hover)).toContain('O elemento "Título" não aceita efeito ao passar o mouse')
    const details = applyLandingOps(doc(), [motion({ alvo: 'secao', id: 'recursos', campo: 'detalhes', valor: false })])
    expect(messages(details)).toContain('A seção "Recursos" não tem detalhes animados')
    // "nenhuma" tira o efeito em qualquer bloco que aceite entrada.
    expect(messages(applyLandingOps(doc(), [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'entrada', valor: 'nenhuma' })]))).toEqual([])
  })

  it('sem catálogo no kit, o documento não aceita movimento (Zaturno continua igual)', () => {
    const value = structuredClone(testModel().fabrica) as LandingDocument
    value.movimento = { ativo: false, rolagemSuave: null }
    expect(landingDocumentSchemas(testModel()).document.safeParse(value).success).toBe(false)
    expect(landingDocumentSchemas(testModel()).motion).toBeNull()
  })

  it('diff: movimento todo no padrão não conta como mudança; o da página aparece no resumo', () => {
    const current = doc()
    const empty = applyLandingOps(current, [motion({ alvo: 'bloco', id: 'inicio-titulo', campo: 'entrada', valor: null })])
    expect(diffLandingDocuments(current, empty).blocosAlterados).toBe(0)
    const page = applyLandingOps(current, [motion({ alvo: 'pagina', campo: 'rolagemSuave', valor: false })])
    const diff = diffLandingDocuments(current, page)
    expect(diff.movimentoAlterado).toBe(true)
    expect(formatLandingDiff(diff)).toContain('animações da página alteradas')
    const section = diffLandingDocuments(current, applyLandingOps(current, [motion({ alvo: 'secao', id: 'inicio', campo: 'gatilho', valor: 'ao-carregar' })]))
    expect(section.secoesAlteradas).toBe(1)
  })

  it('guia do MCP traz o catálogo, os campos e o exemplo de set-motion; sem catálogo, não', () => {
    const guide = landingEditorGuide(model()) as { movimento?: { catalogo: { entradas: unknown[] } }; operacoes: { exemplos: { op: string }[] }; regras: string[]; documento: { menu?: string } }
    expect(guide.movimento?.catalogo.entradas).toEqual(expect.arrayContaining([expect.objectContaining({ token: 'desenhar', blocos: ['separador'] })]))
    expect(guide.operacoes.exemplos.some((example) => example.op === 'set-motion')).toBe(true)
    expect(guide.regras).toContain('Sem mola nem bounce.')
    expect(guide.documento.menu).toContain('lista `itens` do bloco "menu"')
    expect((landingEditorGuide(testModel()) as { movimento?: unknown }).movimento).toBeUndefined()
  })
})

describe('contas do arraste e do redimensionar', () => {
  it('passo de tamanho mais perto (px fixo ou fração da largura)', () => {
    const heights = [{ token: '300', label: '24', px: 24 }, { token: '600', label: '48', px: 48 }]
    expect(nearestSize(heights, 30)?.token).toBe('300')
    expect(nearestSize(heights, 40)?.token).toBe('600')
    const widths = [{ token: '1/2', label: '50%', fracao: 0.5 }, { token: 'full', label: '100%', fracao: 1 }]
    expect(nearestSize(widths, 700, 1000)?.token).toBe('1/2')
    expect(nearestSize(widths, 900, 1000)?.token).toBe('full')
    expect(nearestSize(widths, 900)).toBeNull()
  })

  it('encaixes só nas seções que aceitam o bloco; o mais perto do ponteiro; ímã perto da linha; índice na mesma seção', () => {
    const value = doc()
    const rect = (top: number, height: number) => ({ left: 0, top, width: 1000, height })
    const rects = {
      blocks: new Map([
        ['inicio-titulo', rect(100, 40)],
        ['inicio-texto', rect(160, 40)],
        ['recursos-cartoes', rect(300, 100)],
      ]),
      sections: new Map([
        ['topo', rect(0, 64)],
        ['inicio', rect(80, 140)],
        ['recursos', rect(280, 140)],
        ['rodape', rect(500, 80)],
      ]),
      page: { width: 1000, height: 600, scrollY: 0, viewportHeight: 600 },
    }
    const candidates = dropCandidates(model(), value, rects, 'titulo')
    // Topo e rodapé não aceitam título.
    expect([...new Set(candidates.map((candidate) => candidate.sectionId))]).toEqual(['inicio', 'recursos'])
    const target = nearestDrop(candidates, 152)!
    expect(target).toMatchObject({ sectionId: 'inicio', index: 1 })
    expect(ghostTop(160, target, 1)).toEqual({ top: target.y, snapped: true })
    expect(ghostTop(300, target, 1)).toEqual({ top: 300, snapped: false })
    // Sem ímã (movimento reduzido), o fantasma só segue o ponteiro.
    expect(ghostTop(160, target, 1, false)).toEqual({ top: 160, snapped: false })
    // Zoom de 50%: o ímã alcança o dobro em px da página.
    expect(ghostTop(target.y + 40, target, 0.5).snapped).toBe(true)
    expect(moveIndex({ sectionId: 'inicio', index: 0 }, { sectionId: 'inicio', index: 2 })).toBe(1)
    expect(moveIndex({ sectionId: 'inicio', index: 0 }, { sectionId: 'inicio', index: 1 })).toBeNull()
    expect(moveIndex({ sectionId: 'inicio', index: 0 }, { sectionId: 'recursos', index: 0 })).toBe(0)
  })
})
