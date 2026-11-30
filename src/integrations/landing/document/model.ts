import type { ZodType } from "zod"
import type { LandingColumns, LandingFontOption, LandingLayoutMode, LandingPaletteColor, LandingResponsive, LandingSpacingStep, LandingTextStyle } from "./tokens"

/**
 * Documento da Landing Page por blocos (`schemaVersion: 2`, módulo PURO). A página é uma lista de SEÇÕES (topo, início,
 * recursos... e seções livres), cada uma com BLOCOS (título, texto, cartões, slot de código...). O que cada tipo de
 * seção e de bloco aceita vem do KIT do app (`defineLandingModel`); a biblioteca conhece só a forma genérica.
 */

export const LANDING_SCHEMA_VERSION = 2

/** De onde veio o bloco: do conteúdo de fábrica, de uma pessoa ou de um agente de IA (este fica protegido). */
export const LANDING_BLOCK_ORIGINS = ["fabrica", "pessoa", "ia"] as const
export type LandingBlockOrigin = (typeof LANDING_BLOCK_ORIGINS)[number]

export interface LandingBlockSpacing {
    /** Espaço ANTES do bloco (no lugar do espaçamento da seção); `null` = o da seção. */
    antes: LandingResponsive<string>
    /** Espaço DEPOIS do bloco. */
    depois: LandingResponsive<string>
}

export interface LandingBlock {
    id: string
    tipo: string
    origem: LandingBlockOrigin
    conteudo: Record<string, unknown>
    estilo: LandingTextStyle
    espacamento: LandingBlockSpacing
    /** Colunas ocupadas numa seção em grade. */
    colunas: LandingResponsive<LandingColumns>
}

export interface LandingSectionSpacing {
    /** Respiro de cima e de baixo da seção (`null` = o do componente). */
    topo: LandingResponsive<string>
    base: LandingResponsive<string>
    /** Espaço entre os blocos (`null` = o do componente). */
    gap: LandingResponsive<string>
}

export interface LandingSectionLayout {
    modo: LandingLayoutMode
    colunas: LandingResponsive<LandingColumns>
}

export interface LandingSection {
    id: string
    tipo: string
    visivel: boolean
    /** Nome no menu do topo (seções com âncora). */
    rotuloMenu: string | null
    layout: LandingSectionLayout
    espacamento: LandingSectionSpacing
    blocos: LandingBlock[]
}

export interface LandingSeo {
    titulo: string
    descricao: string
}

export interface LandingDocument {
    schemaVersion: typeof LANDING_SCHEMA_VERSION
    seo: LandingSeo
    secoes: LandingSection[]
}

// ── Campos editáveis (painel auxiliar e edição no lugar) ──────────────────────

interface FieldBase {
    /** Caminho dentro do `conteudo` (ou do item, dentro de uma lista). */
    path: string
    label: string
}

export type LandingFieldDef =
    | (FieldBase & { kind: "texto"; max: number; multilinha?: boolean; opcional?: boolean })
    | (FieldBase & { kind: "selecao"; opcoes: readonly { valor: string; label: string }[]; opcional?: boolean })
    | (FieldBase & { kind: "booleano" })
    | (FieldBase & { kind: "url"; max: number })
    | (FieldBase & { kind: "imagem" })
    | (FieldBase & { kind: "codigo" })
    | (FieldBase & { kind: "lista"; itemLabel: string; min: number; max: number; campos: readonly LandingFieldDef[]; novoItem: () => Record<string, unknown> })

/** Ícone do bloco na biblioteca (nomes do lucide-react mapeados no editor). */
export const LANDING_LIBRARY_ICONS = ["heading", "text", "image", "list", "cards", "quote", "separator", "highlight", "button", "session", "code", "logo", "menu", "theme", "links", "sparkles"] as const
export type LandingLibraryIcon = (typeof LANDING_LIBRARY_ICONS)[number]

export interface LandingBlockTypeModel<C = Record<string, unknown>> {
    tipo: string
    label: string
    descricao: string
    icone: LandingLibraryIcon
    /** Conteúdo do bloco (estrito, sem `.default()`): o mesmo na tela, na API e para os agentes. */
    schema: ZodType<C>
    fields: readonly LandingFieldDef[]
    /** Conteúdo inicial ao adicionar pela biblioteca; sem ele, o bloco não aparece na biblioteca. */
    novo?: () => C
    /** Aceita fonte, cor, peso, tamanho, altura de linha e alinhamento. */
    estilo?: boolean
    /** O conteúdo não é editável aqui (ex.: logo, que vem do Tema); a frase explica por quê. */
    somenteLeitura?: string
    /** Botão de sessão (entrar/cadastrar): remover o último avisa que a página fica sem acesso ao login. */
    sessao?: boolean
    /** Aviso exibido na biblioteca e no painel (ex.: depoimento precisa ser real). */
    aviso?: string
    /** Só cabe nestes tipos de seção (padrão: em qualquer uma). */
    secoes?: readonly string[]
}

export interface LandingSectionTypeModel {
    tipo: string
    label: string
    descricao: string
    /** Não pode ser removida nem escondida. */
    obrigatoria?: boolean
    /** Posição fixa: sempre a primeira ou a última. */
    posicao?: "primeira" | "ultima"
    /** No máximo uma na página. */
    unica?: boolean
    /** Tem âncora e nome no menu do topo. */
    menu?: boolean
    /** Blocos aceitos (padrão: os da biblioteca e os que se declaram para esta seção). */
    blocos?: readonly string[]
    /** O componente posiciona cada bloco (topo, rodapé): o invólucro não ocupa a largura toda nem recebe o espaço da seção. */
    arranjoProprio?: boolean
    /** Nova seção desse tipo (biblioteca: readicionar uma seção de fábrica ou criar uma livre). */
    nova: () => LandingSection
}

export interface LandingKitLimits {
    seoTitulo: number
    seoDescricao: number
    rotuloMenu: number
    secoes: number
    blocosPorSecao: number
    notas: number
}

/** Modelo do kit do app (PURO: servidor e navegador). As telas e o visual ficam no `LandingKitView`. */
export interface LandingKitModel {
    secoes: Readonly<Record<string, LandingSectionTypeModel>>
    blocos: Readonly<Record<string, LandingBlockTypeModel>>
    espacamentos: readonly LandingSpacingStep[]
    cores: readonly LandingPaletteColor[]
    fontes: readonly LandingFontOption[]
    limites: LandingKitLimits
    /** Conteúdo de fábrica (vale sem publicação e é o "Padrão" de espaçamentos). */
    fabrica: LandingDocument
    /** Converte um conteúdo gravado em versão antiga para o documento atual (`null` = não reconhecido). */
    migrar?(stored: unknown): LandingDocument | null
}

export function defineLandingModel(model: LandingKitModel): LandingKitModel {
    for (const [key, section] of Object.entries(model.secoes)) if (key !== section.tipo) throw new Error(`Seção do kit com chave diferente do tipo: ${key}`)
    for (const [key, block] of Object.entries(model.blocos)) if (key !== block.tipo) throw new Error(`Bloco do kit com chave diferente do tipo: ${key}`)
    return model
}

export const LANDING_SLOT_TYPE = "slot"
export const LANDING_FREE_SECTION_TYPE = "livre"
