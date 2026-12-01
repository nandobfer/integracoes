import { z } from 'zod'
import {
  createLandingBlock,
  createLandingSection,
  defineLandingModel,
  landingLibraryBlocks,
  normalizeLandingDocument,
  type LandingBlock,
  type LandingDocument,
  type LandingKitModel,
  type LandingSection,
} from '@nandobfer/integracoes/modules/integrations/landing'

/** Kit de teste da Landing Page: topo, início, recursos, seção livre e rodapé, com os blocos da biblioteca e o logo. */

const library = landingLibraryBlocks({ icones: [{ valor: 'users', label: 'Pessoas' }, { valor: 'shield', label: 'Segurança' }] })

const block = (tipo: string, id: string, conteudo: Record<string, unknown>): LandingBlock => ({ ...createLandingBlock(model0(), tipo, { conteudo, origem: 'fabrica' }), id })

const section = (tipo: string, id: string, blocos: LandingBlock[], rotuloMenu: string | null = null): LandingSection => createLandingSection(tipo, blocos, { id, rotuloMenu })

let cached: LandingKitModel | null = null
function model0(): LandingKitModel {
  if (cached) return cached
  cached = defineLandingModel({
    secoes: {
      topo: { tipo: 'topo', label: 'Topo', descricao: 'Topo fixo', obrigatoria: true, posicao: 'primeira', blocos: ['logo', 'botoes-sessao', 'botao'], nova: () => section('topo', 'topo', []) },
      inicio: { tipo: 'inicio', label: 'Início', descricao: 'Início', obrigatoria: true, unica: true, nova: () => section('inicio', 'inicio', []) },
      recursos: { tipo: 'recursos', label: 'Recursos', descricao: 'Recursos', unica: true, menu: true, nova: () => section('recursos', 'recursos', [], 'Recursos') },
      livre: { tipo: 'livre', label: 'Seção livre', descricao: 'Seção livre', nova: () => createLandingSection('livre') },
      rodape: { tipo: 'rodape', label: 'Rodapé', descricao: 'Rodapé', obrigatoria: true, posicao: 'ultima', blocos: ['logo', 'texto'], nova: () => section('rodape', 'rodape', []) },
    },
    blocos: {
      ...library,
      logo: { tipo: 'logo', label: 'Logo', descricao: 'Logo do Tema', icone: 'logo', schema: z.strictObject({}), fields: [], somenteLeitura: 'O logo vem da integração Tema.', secoes: ['topo', 'rodape'] },
    },
    espacamentos: [
      { token: '0', px: 0 },
      { token: '150', px: 12 },
      { token: '400', px: 32 },
      { token: '800', px: 64 },
    ],
    cores: [
      { token: 'foreground', label: 'Texto' },
      { token: 'primary', label: 'Primária' },
    ],
    fontes: [
      { token: 'sans', label: 'Inter' },
      { token: 'display', label: 'Playfair Display' },
    ],
    limites: { seoTitulo: 70, seoDescricao: 160, rotuloMenu: 40, secoes: 20, blocosPorSecao: 30, notas: 500 },
    fabrica: undefined as unknown as LandingDocument,
    migrar: (stored) => {
      const old = stored as { titulo?: unknown } | null
      if (!old || typeof old.titulo !== 'string') return null
      const doc = factory()
      doc.secoes[1].blocos[0].conteudo = { texto: old.titulo, nivel: 'h2' }
      return doc
    },
  })
  ;(cached as { fabrica: LandingDocument }).fabrica = factory()
  return cached
}

export function factory(): LandingDocument {
  return {
    schemaVersion: 2,
    seo: { titulo: 'Título', descricao: 'Descrição' },
    secoes: [
      section('topo', 'topo', [block('logo', 'topo-logo', {}), block('botoes-sessao', 'topo-botoes', { comecar: 'Criar conta', entrar: 'Entrar', acessar: 'Acessar', mostrarEntrar: true })]),
      section('inicio', 'inicio', [block('titulo', 'inicio-titulo', { texto: 'Olá', nivel: 'h2' }), block('texto', 'inicio-texto', { texto: 'Bem-vindo' })]),
      section('recursos', 'recursos', [block('cartoes', 'recursos-cartoes', { itens: [{ id: 'c1', icone: 'users', titulo: 'Um', texto: 'Texto um' }] })], 'Recursos'),
      section('rodape', 'rodape', [block('logo', 'rodape-logo', {}), block('texto', 'rodape-frase', { texto: 'Frase' })]),
    ],
  }
}

export const testModel = (): LandingKitModel => model0()

let motionCached: LandingKitModel | null = null

/**
 * Kit de teste com os recursos opcionais da MON-9: catálogo de movimento, menu como lista (bloco `menu`, único),
 * tamanhos da biblioteca, logo com altura (teto no topo) e regras/avisos do kit. Mesmo conteúdo de fábrica.
 */
export function motionModel(): LandingKitModel {
  if (motionCached) return motionCached
  const base = model0()
  const sized = landingLibraryBlocks({
    icones: [{ valor: 'users', label: 'Pessoas' }],
    tamanhos: { imagem: [{ token: '1/2', label: '50%', fracao: 0.5 }, { token: 'full', label: '100%', fracao: 1 }], botoes: true, iconeCartoes: [{ token: '600', label: '48 px', px: 48 }] },
  })
  const heights = [{ token: '300', label: '24 px', px: 24 }, { token: '600', label: '48 px', px: 48 }, { token: '1000', label: '80 px', px: 80 }]
  motionCached = defineLandingModel({
    ...base,
    secoes: {
      ...base.secoes,
      topo: { ...base.secoes.topo, obrigatoria: false, blocos: ['logo', 'menu', 'botoes-sessao', 'botao'] },
      inicio: { ...base.secoes.inicio, movimento: { detalhes: 'Moldura animada' } },
      rodape: { ...base.secoes.rodape, obrigatoria: false },
    },
    blocos: {
      ...sized,
      cartoes: { ...sized.cartoes, movimento: { entrada: true, interacao: true, detalhes: 'Cartões um depois do outro' } },
      botao: { ...sized.botao, movimento: { entrada: true, interacao: true } },
      logo: {
        tipo: 'logo',
        label: 'Logo',
        descricao: 'Logo do Tema',
        icone: 'logo',
        secoes: ['topo', 'rodape'],
        schema: z.strictObject({ altura: z.strictObject({ base: z.enum(['300', '600', '1000']).nullable(), lg: z.enum(['300', '600', '1000']).nullable() }) }),
        fields: [{ kind: 'tamanho', path: 'altura', label: 'Altura do logo', propriedade: 'h', opcoes: heights, opcoesPorSecao: { topo: ['300', '600'] }, arrastavel: 'vertical' }],
        novo: () => ({ altura: { base: null, lg: null } }),
        normalizar: (conteudo) => ({ altura: { base: null, lg: null }, ...conteudo }),
      },
      menu: {
        tipo: 'menu',
        label: 'Menu',
        descricao: 'Itens do menu',
        icone: 'menu',
        unico: true,
        secoes: ['topo'],
        schema: z.strictObject({ itens: z.array(z.strictObject({ id: z.string(), rotulo: z.string().min(1), href: z.string().min(1) })).max(8) }),
        fields: [{ kind: 'lista', path: 'itens', label: 'Itens', itemLabel: 'Item', min: 0, max: 8, campos: [{ kind: 'texto', path: 'rotulo', label: 'Texto', max: 40 }, { kind: 'destino', path: 'href', label: 'Destino', max: 500 }], novoItem: () => ({ id: 'novo', rotulo: 'Novo', href: '#' }) }],
        novo: () => ({ itens: [] }),
      },
    },
    menu: { bloco: 'menu', campo: 'itens' },
    movimentos: {
      entradas: [{ token: 'subir', label: 'Esmaecer e subir' }, { token: 'desenhar', label: 'Desenhar', blocos: ['separador'] }],
      duracoes: [{ token: '300', ms: 300 }, { token: '500', ms: 500 }],
      atrasos: [{ token: '0', ms: 0 }, { token: '90', ms: 90 }],
      intervalos: [{ token: '90', ms: 90 }],
      interacoes: [{ token: 'borda', label: 'Borda primária', blocos: ['cartoes'] }, { token: 'seta', label: 'Seta desliza', blocos: ['botao'] }],
      lacos: [{ token: 'vai-e-vem', label: 'Vai e vem' }],
      regras: ['Sem mola nem bounce.'],
    },
    problemas: (doc) => (doc.seo.titulo === 'proibido' ? [{ path: ['seo', 'titulo'], message: 'Título proibido pelo kit' }] : []),
    avisos: (doc) => (doc.secoes.some((section) => section.tipo === 'rodape') ? [] : ['A página fica sem rodapé.']),
    normalizar: (doc) => {
      const topo = doc.secoes.find((section) => section.tipo === 'topo')
      if (topo && !topo.blocos.some((item) => item.tipo === 'menu')) topo.blocos.splice(1, 0, { ...createLandingBlock(motionCached!, 'menu', { origem: 'fabrica' }), id: 'topo-menu', conteudo: { itens: [{ id: 'menu-recursos', rotulo: 'Recursos', href: '#recursos' }] } })
      return doc
    },
  })
  ;(motionCached as { fabrica: LandingDocument }).fabrica = normalizeLandingDocument(motionCached, factory()) as LandingDocument
  return motionCached
}
