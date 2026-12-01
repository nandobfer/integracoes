/**
 * Vocabulário de estilo do editor da Landing Page (módulo PURO): todo valor de estilo, espaçamento e colunas é um
 * TOKEN, nunca um número livre. A escala de espaçamento, as cores e as fontes vêm do kit do app (os tokens do Tailwind
 * dele); pesos, tamanhos, alturas de linha, alinhamentos e colunas são os utilitários padrão do Tailwind.
 *
 * Valor responsivo: `base` vale no celular e `lg` a partir da largura grande; `null` = "Padrão" (o do componente).
 */
export const LANDING_FONT_WEIGHTS = ["normal", "medium", "semibold", "bold"];
export const LANDING_FONT_WEIGHT_LABELS = { normal: "Normal", medium: "Médio", semibold: "Seminegrito", bold: "Negrito" };
export const LANDING_TEXT_SIZES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"];
export const LANDING_TEXT_SIZE_LABELS = {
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
};
export const LANDING_LINE_HEIGHTS = ["none", "tight", "snug", "normal", "relaxed", "loose"];
export const LANDING_LINE_HEIGHT_LABELS = { none: "Colada", tight: "Justa", snug: "Pouco justa", normal: "Normal", relaxed: "Arejada", loose: "Bem arejada" };
export const LANDING_TEXT_ALIGNS = ["left", "center", "right", "justify"];
export const LANDING_TEXT_ALIGN_LABELS = { left: "À esquerda", center: "Centralizado", right: "À direita", justify: "Justificado" };
/** Colunas de uma seção em grade e quantas colunas um bloco ocupa. */
export const LANDING_COLUMNS = [1, 2, 3, 4];
export const LANDING_LAYOUT_MODES = ["pilha", "grade"];
export const LANDING_LAYOUT_MODE_LABELS = { pilha: "Em pilha", grade: "Em grade" };
export const LANDING_DEVICE_KEY = { desktop: "lg", celular: "base" };
/** Valor vigente num modo: no desktop, o `lg` (ou o `base` herdado); no celular, o `base`. */
export function responsiveValue(value, device) {
    return device === "desktop" ? (value.lg ?? value.base) : value.base;
}
const responsive = (prefix, value) => {
    const out = [];
    if (value.base !== null)
        out.push(`${prefix}-${value.base}`);
    if (value.lg !== null)
        out.push(`lg:${prefix}-${value.lg}`);
    return out;
};
export function spacingClasses(property, value) {
    return responsive(property, value);
}
export function gridColumnClasses(value) {
    return responsive("grid-cols", value);
}
export function columnSpanClasses(value) {
    return responsive("col-span", value);
}
/** Classes de um campo de tamanho (`h-600`, `lg:w-1/2`); valor fora do formato = nenhuma. */
export function sizeClasses(property, value) {
    if (!value || typeof value !== "object")
        return [];
    const { base, lg } = value;
    return responsive(property, { base: typeof base === "string" ? base : null, lg: typeof lg === "string" ? lg : null });
}
export const EMPTY_RESPONSIVE = Object.freeze({ base: null, lg: null });
export const emptyResponsive = () => ({ base: null, lg: null });
export const emptyTextStyle = () => ({ fonte: null, cor: null, peso: null, tamanho: emptyResponsive(), alturaLinha: null, alinhamento: null });
/** Classes do estilo de texto (só o que não é "Padrão"). */
export function textStyleClasses(style) {
    const out = [];
    if (style.fonte)
        out.push(`font-${style.fonte}`);
    if (style.cor)
        out.push(`text-${style.cor}`);
    if (style.peso)
        out.push(`font-${style.peso}`);
    out.push(...responsive("text", style.tamanho));
    if (style.alturaLinha)
        out.push(`leading-${style.alturaLinha}`);
    if (style.alinhamento)
        out.push(`text-${style.alinhamento}`);
    return out;
}
export function isTextStyleEmpty(style) {
    return textStyleClasses(style).length === 0;
}
