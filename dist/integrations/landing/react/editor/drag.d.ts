import type { LandingDocument, LandingKitModel, LandingSection } from "../../document/definition";
import type { FrameRects, PageRect } from "./frame-geometry";
/**
 * Contas do arraste de blocos na prévia (módulo PURO, coordenadas da PÁGINA): os encaixes onde o bloco pode cair, o
 * encaixe mais perto do ponteiro, o "ímã" que puxa o fantasma para a linha e o índice final na mesma seção.
 */
export interface DropTarget {
    sectionId: string;
    index: number;
}
export interface DropCandidate extends DropTarget {
    /** Linha do encaixe (y da página) e a faixa horizontal da seção. */
    y: number;
    left: number;
    width: number;
}
/** Distância do ímã, em pixels da tela (dividida pelo zoom). */
export declare const LANDING_DRAG_MAGNET_SCREEN_PX = 24;
/** Posições de inserção numa seção: antes de cada bloco e depois do último (y no meio do espaço). */
export declare function insertionPoints(section: LandingSection, rect: PageRect, rects: FrameRects): {
    index: number;
    y: number;
}[];
/** Encaixes das seções visíveis que aceitam o tipo de bloco. */
export declare function dropCandidates(model: LandingKitModel, doc: LandingDocument, rects: FrameRects, blockType: string): DropCandidate[];
/** O encaixe mais perto do ponteiro (na vertical; empate fica com o primeiro). */
export declare function nearestDrop(candidates: readonly DropCandidate[], pointerY: number): DropCandidate | null;
/** Topo do fantasma: segue o ponteiro e, perto da linha do encaixe, gruda nela (sem ímã com movimento reduzido). */
export declare function ghostTop(followTop: number, target: DropCandidate | null, scale: number, magnet?: boolean): {
    top: number;
    snapped: boolean;
};
/** Índice para `move-block`: na mesma seção, descer passa por cima da posição antiga (o redutor tira antes de pôr). `null` = não sai do lugar. */
export declare function moveIndex(from: {
    sectionId: string;
    index: number;
}, target: DropTarget): number | null;
