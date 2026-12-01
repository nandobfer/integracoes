import type { LandingDocument, LandingKitModel, LandingSection } from "../../document/definition"
import { blockAllowedIn } from "../../document/rules"
import type { FrameRects, PageRect } from "./frame-geometry"

/**
 * Contas do arraste de blocos na prévia (módulo PURO, coordenadas da PÁGINA): os encaixes onde o bloco pode cair, o
 * encaixe mais perto do ponteiro, o "ímã" que puxa o fantasma para a linha e o índice final na mesma seção.
 */

export interface DropTarget {
    sectionId: string
    index: number
}

export interface DropCandidate extends DropTarget {
    /** Linha do encaixe (y da página) e a faixa horizontal da seção. */
    y: number
    left: number
    width: number
}

/** Distância do ímã, em pixels da tela (dividida pelo zoom). */
export const LANDING_DRAG_MAGNET_SCREEN_PX = 24

/** Posições de inserção numa seção: antes de cada bloco e depois do último (y no meio do espaço). */
export function insertionPoints(section: LandingSection, rect: PageRect, rects: FrameRects): { index: number; y: number }[] {
    const blocks = section.blocos.map((block) => rects.blocks.get(block.id)).filter((item): item is PageRect => Boolean(item))
    if (!blocks.length) return [{ index: 0, y: rect.top + rect.height / 2 }]
    const points = [{ index: 0, y: blocks[0].top - 4 }]
    for (let i = 1; i < blocks.length; i++) points.push({ index: i, y: (blocks[i - 1].top + blocks[i - 1].height + blocks[i].top) / 2 })
    points.push({ index: blocks.length, y: blocks[blocks.length - 1].top + blocks[blocks.length - 1].height + 4 })
    return points
}

/** Encaixes das seções visíveis que aceitam o tipo de bloco. */
export function dropCandidates(model: LandingKitModel, doc: LandingDocument, rects: FrameRects, blockType: string): DropCandidate[] {
    return doc.secoes
        .filter((section) => section.visivel && blockAllowedIn(model, section.tipo, blockType))
        .flatMap((section) => {
            const rect = rects.sections.get(section.id)
            if (!rect) return []
            return insertionPoints(section, rect, rects).map((point) => ({ sectionId: section.id, index: point.index, y: point.y, left: rect.left, width: rect.width }))
        })
}

/** O encaixe mais perto do ponteiro (na vertical; empate fica com o primeiro). */
export function nearestDrop(candidates: readonly DropCandidate[], pointerY: number): DropCandidate | null {
    let best: DropCandidate | null = null
    for (const candidate of candidates) if (!best || Math.abs(candidate.y - pointerY) < Math.abs(best.y - pointerY)) best = candidate
    return best
}

/** Topo do fantasma: segue o ponteiro e, perto da linha do encaixe, gruda nela (sem ímã com movimento reduzido). */
export function ghostTop(followTop: number, target: DropCandidate | null, scale: number, magnet = true): { top: number; snapped: boolean } {
    if (!magnet || !target) return { top: followTop, snapped: false }
    const threshold = LANDING_DRAG_MAGNET_SCREEN_PX / Math.max(scale, 0.05)
    return Math.abs(followTop - target.y) <= threshold ? { top: target.y, snapped: true } : { top: followTop, snapped: false }
}

/** Índice para `move-block`: na mesma seção, descer passa por cima da posição antiga (o redutor tira antes de pôr). `null` = não sai do lugar. */
export function moveIndex(from: { sectionId: string; index: number }, target: DropTarget): number | null {
    const index = from.sectionId === target.sectionId && target.index > from.index ? target.index - 1 : target.index
    return from.sectionId === target.sectionId && index === from.index ? null : index
}
