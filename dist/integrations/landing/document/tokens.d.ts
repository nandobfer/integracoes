/**
 * Vocabulário de estilo do editor da Landing Page (módulo PURO): todo valor de estilo, espaçamento e colunas é um
 * TOKEN, nunca um número livre. A escala de espaçamento, as cores e as fontes vêm do kit do app (os tokens do Tailwind
 * dele); pesos, tamanhos, alturas de linha, alinhamentos e colunas são os utilitários padrão do Tailwind.
 *
 * Valor responsivo: `base` vale no celular e `lg` a partir da largura grande; `null` = "Padrão" (o do componente).
 */
export interface LandingResponsive<T> {
    base: T | null;
    lg: T | null;
}
export declare const LANDING_FONT_WEIGHTS: readonly ["normal", "medium", "semibold", "bold"];
export type LandingFontWeight = (typeof LANDING_FONT_WEIGHTS)[number];
export declare const LANDING_FONT_WEIGHT_LABELS: Record<LandingFontWeight, string>;
export declare const LANDING_TEXT_SIZES: readonly ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"];
export type LandingTextSize = (typeof LANDING_TEXT_SIZES)[number];
export declare const LANDING_TEXT_SIZE_LABELS: Record<LandingTextSize, string>;
export declare const LANDING_LINE_HEIGHTS: readonly ["none", "tight", "snug", "normal", "relaxed", "loose"];
export type LandingLineHeight = (typeof LANDING_LINE_HEIGHTS)[number];
export declare const LANDING_LINE_HEIGHT_LABELS: Record<LandingLineHeight, string>;
export declare const LANDING_TEXT_ALIGNS: readonly ["left", "center", "right", "justify"];
export type LandingTextAlign = (typeof LANDING_TEXT_ALIGNS)[number];
export declare const LANDING_TEXT_ALIGN_LABELS: Record<LandingTextAlign, string>;
/** Colunas de uma seção em grade e quantas colunas um bloco ocupa. */
export declare const LANDING_COLUMNS: readonly [1, 2, 3, 4];
export type LandingColumns = (typeof LANDING_COLUMNS)[number];
export declare const LANDING_LAYOUT_MODES: readonly ["pilha", "grade"];
export type LandingLayoutMode = (typeof LANDING_LAYOUT_MODES)[number];
export declare const LANDING_LAYOUT_MODE_LABELS: Record<LandingLayoutMode, string>;
/** Passo da escala de espaçamento do app: `token` vira a classe (`pt-800`) e `px` é o valor exibido. */
export interface LandingSpacingStep {
    token: string;
    px: number;
}
/** Cor da paleta do Tema (`text-{token}`). */
export interface LandingPaletteColor {
    token: string;
    label: string;
}
/** Fonte da lista curada (`font-{token}`), já carregada pelo app. */
export interface LandingFontOption {
    token: string;
    label: string;
}
/** Modo da prévia: celular grava o valor `base`; desktop, o `lg`. */
export type LandingDevice = "desktop" | "celular";
export declare const LANDING_DEVICE_KEY: Record<LandingDevice, keyof LandingResponsive<unknown>>;
/** Valor vigente num modo: no desktop, o `lg` (ou o `base` herdado); no celular, o `base`. */
export declare function responsiveValue<T>(value: LandingResponsive<T>, device: LandingDevice): T | null;
/** Propriedades de espaçamento que o editor muda. */
export type LandingSpacingProperty = "pt" | "pb" | "mt" | "mb" | "gap";
export declare function spacingClasses(property: LandingSpacingProperty, value: LandingResponsive<string>): string[];
export declare function gridColumnClasses(value: LandingResponsive<LandingColumns>): string[];
export declare function columnSpanClasses(value: LandingResponsive<LandingColumns>): string[];
/** Classes de um campo de tamanho (`h-600`, `lg:w-1/2`); valor fora do formato = nenhuma. */
export declare function sizeClasses(property: string, value: unknown): string[];
export interface LandingTextStyle {
    fonte: string | null;
    cor: string | null;
    peso: LandingFontWeight | null;
    tamanho: LandingResponsive<LandingTextSize>;
    alturaLinha: LandingLineHeight | null;
    alinhamento: LandingTextAlign | null;
}
export declare const EMPTY_RESPONSIVE: LandingResponsive<never>;
export declare const emptyResponsive: <T>() => LandingResponsive<T>;
export declare const emptyTextStyle: () => LandingTextStyle;
/** Classes do estilo de texto (só o que não é "Padrão"). */
export declare function textStyleClasses(style: LandingTextStyle): string[];
export declare function isTextStyleEmpty(style: LandingTextStyle): boolean;
