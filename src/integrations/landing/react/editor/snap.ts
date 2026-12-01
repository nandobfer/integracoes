import type { LandingSizeOption } from "../../document/definition"
import type { LandingColumns, LandingSpacingStep } from "../../document/tokens"

/**
 * Contas do arraste de espaçamento e de largura (módulo PURO). Tudo em coordenadas da PÁGINA (dentro da prévia); a
 * distância de atração vem em pixels da TELA e é dividida pelo zoom, para "grudar" igual em qualquer nível de zoom.
 */

/** Distância de atração das guias, em pixels da tela. */
export const LANDING_SNAP_SCREEN_PX = 8

export const snapThreshold = (scale: number) => LANDING_SNAP_SCREEN_PX / Math.max(scale, 0.05)

/** Passo da escala mais próximo de um valor em px (nunca negativo). */
export function nearestStep(steps: readonly LandingSpacingStep[], px: number): LandingSpacingStep {
    const target = Math.max(0, px)
    return steps.reduce((best, step) => (Math.abs(step.px - target) < Math.abs(best.px - target) ? step : best), steps[0])
}

/** Atrai a posição para a guia mais próxima dentro da distância (`null` = nenhuma guia perto). */
export function snapToGuides(position: number, guides: readonly number[], threshold: number): { position: number; guide: number | null } {
    let best: number | null = null
    for (const guide of guides) if (Math.abs(guide - position) <= threshold && (best === null || Math.abs(guide - position) < Math.abs(best - position))) best = guide
    return { position: best ?? position, guide: best }
}

export interface SpacingDragInput {
    /** Valor em px no começo do arraste. */
    startPx: number
    /** Deslocamento do ponteiro desde o começo (px da página). */
    delta: number
    /** Borda arrastada no começo (px da página) e as guias (bordas e centros de outros elementos). */
    edgeStart: number
    guides: readonly number[]
    scale: number
    steps: readonly LandingSpacingStep[]
}

/** Valor de espaçamento depois de arrastar: guias primeiro, depois o passo da escala mais próximo. */
export function dragSpacing(input: SpacingDragInput): { step: LandingSpacingStep; guide: number | null } {
    const snapped = snapToGuides(input.edgeStart + input.delta, input.guides, snapThreshold(input.scale))
    return { step: nearestStep(input.steps, input.startPx + (snapped.position - input.edgeStart)), guide: snapped.guide }
}

/** Colunas ocupadas por uma largura arrastada numa grade de `total` colunas (de 1 até `total`). */
export function columnsForWidth(width: number, contentWidth: number, total: number, scale: number): { colunas: LandingColumns; guide: number } {
    const columnWidth = contentWidth / Math.max(total, 1)
    const guides = Array.from({ length: total }, (_, index) => (index + 1) * columnWidth)
    const snapped = snapToGuides(width, guides, Math.max(snapThreshold(scale), columnWidth / 2))
    const colunas = Math.min(total, Math.max(1, Math.round(snapped.position / columnWidth))) as LandingColumns
    return { colunas, guide: colunas * columnWidth }
}

/**
 * Passo de tamanho mais perto do arraste: `px` fixo (altura do logo) ou `fracao` da largura disponível (largura da
 * imagem, com `available` em px). Passos sem a medida do modo são ignorados; sem nenhum, `null`.
 */
export function nearestSize(options: readonly LandingSizeOption[], value: number, available?: number): LandingSizeOption | null {
    const measured = options
        .map((option) => ({ option, px: option.px ?? (option.fracao !== undefined && available ? option.fracao * available : null) }))
        .filter((entry): entry is { option: LandingSizeOption; px: number } => entry.px !== null)
    if (!measured.length) return null
    return measured.reduce((best, entry) => (Math.abs(entry.px - value) < Math.abs(best.px - value) ? entry : best)).option
}

/** Guias horizontais da página: bordas de cima e de baixo e o centro de cada elemento. */
export function horizontalGuides(rects: Iterable<{ top: number; height: number }>, exclude?: { top: number; height: number }): number[] {
    const out: number[] = []
    for (const rect of rects) {
        if (exclude && rect.top === exclude.top && rect.height === exclude.height) continue
        out.push(rect.top, rect.top + rect.height, rect.top + rect.height / 2)
    }
    return out
}
