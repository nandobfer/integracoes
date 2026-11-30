/**
 * Cor do Tema: conversões e contraste, extraídos do whitelabel do Zaturno (ZC-3). Os cálculos usam OKLCH (perceptual)
 * e o contraste da WCAG 2.x. Sem dependências: roda no servidor e no navegador.
 */
export declare const brandValueNames: readonly ["bold", "bold-hovered", "bold-pressed", "subtlest", "text"];
export type BrandValueName = (typeof brandValueNames)[number];
export type BrandValues = Record<BrandValueName, string>;
/** Contraste mínimo do texto sobre a marca e da marca como texto (WCAG AA, texto normal). */
export declare const MIN_CONTRAST = 4.5;
/** "#1c5d7a", "1C5D7A" → "#1C5D7A"; qualquer outra coisa → null. */
export declare function normalizeHex(value: string): string | null;
/** Luminância relativa da WCAG 2.x. */
export declare function relativeLuminance(hex: string): number;
export declare function contrastRatio(a: string, b: string): number;
export type Oklch = {
    l: number;
    c: number;
    h: number;
};
export declare function hexToOklch(hex: string): Oklch;
/** OKLCH → hex. Fora do sRGB, reduz o croma (mantém tom e luminosidade). */
export declare function oklchToHex(color: Oklch): string;
/**
 * Anda na luminosidade (para baixo ou para cima) até a cor atingir o contraste com todas as referências.
 * Devolve a cor mais próxima da original que passa.
 */
export declare function reachContrast(color: Oklch, against: string[], direction: -1 | 1): Oklch;
/**
 * Os 5 valores de marca a partir de um par já escolhido (destaque no claro e no escuro). Cada lado só muda se não
 * atingir o contraste. Cor inválida: null.
 */
export declare function brandFromPair(lightValue: string, darkValue: string): {
    light: BrandValues;
    dark: BrandValues;
} | null;
/** Seis cores de gráfico a partir da cor da marca (tons vizinhos no círculo cromático, luminosidade alternada). */
export declare function chartPalette(primary: string): string[];
