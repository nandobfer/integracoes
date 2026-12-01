/**
 * Vocabulário de estilo do editor da Landing Page (módulo PURO): todo valor de estilo, espaçamento e colunas é um
 * TOKEN, nunca um número livre. A escala de espaçamento, as cores e as fontes vêm do kit do app (os tokens do Tailwind
 * dele); pesos, tamanhos, alturas de linha, alinhamentos e colunas são os utilitários padrão do Tailwind.
 *
 * Valor responsivo: `base` vale no celular e `lg` a partir da largura grande; `null` = "Padrão" (o do componente).
 */

export interface LandingResponsive<T> {
    base: T | null
    lg: T | null
}

export const LANDING_FONT_WEIGHTS = ["normal", "medium", "semibold", "bold"] as const
export type LandingFontWeight = (typeof LANDING_FONT_WEIGHTS)[number]
export const LANDING_FONT_WEIGHT_LABELS: Record<LandingFontWeight, string> = { normal: "Normal", medium: "Médio", semibold: "Seminegrito", bold: "Negrito" }

export const LANDING_TEXT_SIZES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"] as const
export type LandingTextSize = (typeof LANDING_TEXT_SIZES)[number]
export const LANDING_TEXT_SIZE_LABELS: Record<LandingTextSize, string> = {
    xs: "Muito pequeno",
    sm: "Pequeno",
    base: "Normal",
    lg: "Médio",
    xl: "Grande",
    "2xl": "Maior",
    "3xl": "Título pequeno",
    "4xl": "Título",
    "5xl": "Título grande",
    "6xl": "Título enorme",
}

export const LANDING_LINE_HEIGHTS = ["none", "tight", "snug", "normal", "relaxed", "loose"] as const
export type LandingLineHeight = (typeof LANDING_LINE_HEIGHTS)[number]
export const LANDING_LINE_HEIGHT_LABELS: Record<LandingLineHeight, string> = { none: "Colada", tight: "Justa", snug: "Pouco justa", normal: "Normal", relaxed: "Arejada", loose: "Bem arejada" }

export const LANDING_TEXT_ALIGNS = ["left", "center", "right", "justify"] as const
export type LandingTextAlign = (typeof LANDING_TEXT_ALIGNS)[number]
export const LANDING_TEXT_ALIGN_LABELS: Record<LandingTextAlign, string> = { left: "À esquerda", center: "Centralizado", right: "À direita", justify: "Justificado" }

/** Colunas de uma seção em grade e quantas colunas um bloco ocupa. */
export const LANDING_COLUMNS = [1, 2, 3, 4] as const
export type LandingColumns = (typeof LANDING_COLUMNS)[number]

export const LANDING_LAYOUT_MODES = ["pilha", "grade"] as const
export type LandingLayoutMode = (typeof LANDING_LAYOUT_MODES)[number]
export const LANDING_LAYOUT_MODE_LABELS: Record<LandingLayoutMode, string> = { pilha: "Em pilha", grade: "Em grade" }

/** Passo da escala de espaçamento do app: `token` vira a classe (`pt-800`) e `px` é o valor exibido. */
export interface LandingSpacingStep {
    token: string
    px: number
}

/** Cor da paleta do Tema (`text-{token}`). */
export interface LandingPaletteColor {
    token: string
    label: string
}

/** Fonte da lista curada (`font-{token}`), já carregada pelo app. */
export interface LandingFontOption {
    token: string
    label: string
}

/** Modo da prévia: celular grava o valor `base`; desktop, o `lg`. */
export type LandingDevice = "desktop" | "celular"
export const LANDING_DEVICE_KEY: Record<LandingDevice, keyof LandingResponsive<unknown>> = { desktop: "lg", celular: "base" }

/** Valor vigente num modo: no desktop, o `lg` (ou o `base` herdado); no celular, o `base`. */
export function responsiveValue<T>(value: LandingResponsive<T>, device: LandingDevice): T | null {
    return device === "desktop" ? (value.lg ?? value.base) : value.base
}

const responsive = (prefix: string, value: LandingResponsive<string | number>): string[] => {
    const out: string[] = []
    if (value.base !== null) out.push(`${prefix}-${value.base}`)
    if (value.lg !== null) out.push(`lg:${prefix}-${value.lg}`)
    return out
}

/** Propriedades de espaçamento que o editor muda. */
export type LandingSpacingProperty = "pt" | "pb" | "mt" | "mb" | "gap"

export function spacingClasses(property: LandingSpacingProperty, value: LandingResponsive<string>): string[] {
    return responsive(property, value)
}

export function gridColumnClasses(value: LandingResponsive<LandingColumns>): string[] {
    return responsive("grid-cols", value)
}

export function columnSpanClasses(value: LandingResponsive<LandingColumns>): string[] {
    return responsive("col-span", value)
}

/** Classes de um campo de tamanho (`h-600`, `lg:w-1/2`); valor fora do formato = nenhuma. */
export function sizeClasses(property: string, value: unknown): string[] {
    if (!value || typeof value !== "object") return []
    const { base, lg } = value as Partial<LandingResponsive<unknown>>
    return responsive(property, { base: typeof base === "string" ? base : null, lg: typeof lg === "string" ? lg : null })
}

export interface LandingTextStyle {
    fonte: string | null
    cor: string | null
    peso: LandingFontWeight | null
    tamanho: LandingResponsive<LandingTextSize>
    alturaLinha: LandingLineHeight | null
    alinhamento: LandingTextAlign | null
}

export const EMPTY_RESPONSIVE = Object.freeze({ base: null, lg: null }) as LandingResponsive<never>

export const emptyResponsive = <T>(): LandingResponsive<T> => ({ base: null, lg: null })

export const emptyTextStyle = (): LandingTextStyle => ({ fonte: null, cor: null, peso: null, tamanho: emptyResponsive(), alturaLinha: null, alinhamento: null })

/** Classes do estilo de texto (só o que não é "Padrão"). */
export function textStyleClasses(style: LandingTextStyle): string[] {
    const out: string[] = []
    if (style.fonte) out.push(`font-${style.fonte}`)
    if (style.cor) out.push(`text-${style.cor}`)
    if (style.peso) out.push(`font-${style.peso}`)
    out.push(...responsive("text", style.tamanho))
    if (style.alturaLinha) out.push(`leading-${style.alturaLinha}`)
    if (style.alinhamento) out.push(`text-${style.alinhamento}`)
    return out
}

export function isTextStyleEmpty(style: LandingTextStyle): boolean {
    return textStyleClasses(style).length === 0
}
