import { z } from 'zod'
import {
  createLandingBlock,
  createLandingSection,
  defineLandingModel,
  landingLibraryBlocks,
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
