import type { LandingSizeOption } from "../../document/definition";
import type { LandingColumns, LandingSpacingStep } from "../../document/tokens";
/**
 * Contas do arraste de espaçamento e de largura (módulo PURO). Tudo em coordenadas da PÁGINA (dentro da prévia); a
 * distância de atração vem em pixels da TELA e é dividida pelo zoom, para "grudar" igual em qualquer nível de zoom.
 */
/** Distância de atração das guias, em pixels da tela. */
export declare const LANDING_SNAP_SCREEN_PX = 8;
export declare const snapThreshold: (scale: number) => number;
/** Passo da escala mais próximo de um valor em px (nunca negativo). */
export declare function nearestStep(steps: readonly LandingSpacingStep[], px: number): LandingSpacingStep;
/** Atrai a posição para a guia mais próxima dentro da distância (`null` = nenhuma guia perto). */
export declare function snapToGuides(position: number, guides: readonly number[], threshold: number): {
    position: number;
    guide: number | null;
};
export interface SpacingDragInput {
    /** Valor em px no começo do arraste. */
    startPx: number;
    /** Deslocamento do ponteiro desde o começo (px da página). */
    delta: number;
    /** Borda arrastada no começo (px da página) e as guias (bordas e centros de outros elementos). */
    edgeStart: number;
    guides: readonly number[];
    scale: number;
    steps: readonly LandingSpacingStep[];
}
/** Valor de espaçamento depois de arrastar: guias primeiro, depois o passo da escala mais próximo. */
export declare function dragSpacing(input: SpacingDragInput): {
    step: LandingSpacingStep;
    guide: number | null;
};
/** Colunas ocupadas por uma largura arrastada numa grade de `total` colunas (de 1 até `total`). */
export declare function columnsForWidth(width: number, contentWidth: number, total: number, scale: number): {
    colunas: LandingColumns;
    guide: number;
};
/**
 * Passo de tamanho mais perto do arraste: `px` fixo (altura do logo) ou `fracao` da largura disponível (largura da
 * imagem, com `available` em px). Passos sem a medida do modo são ignorados; sem nenhum, `null`.
 */
export declare function nearestSize(options: readonly LandingSizeOption[], value: number, available?: number): LandingSizeOption | null;
/** Guias horizontais da página: bordas de cima e de baixo e o centro de cada elemento. */
export declare function horizontalGuides(rects: Iterable<{
    top: number;
    height: number;
}>, exclude?: {
    top: number;
    height: number;
}): number[];
