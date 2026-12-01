import type { LandingBlock } from "../../document/definition";
import { type DropCandidate, type DropTarget } from "./drag";
import type { FrameRects } from "./frame-geometry";
import type { LibraryTarget } from "./BlockLibrary";
export type { DropTarget } from "./drag";
/**
 * Os botões ficam nas pontas (elementos à direita, seções à esquerda) para não cobrir os puxadores de espaçamento, que
 * ficam no centro das bordas.
 *
 * Estrutura na prévia (dentro do iframe): botões "Adicionar" entre os blocos da seção em foco e entre as seções, e,
 * durante o arraste de um bloco, as faixas onde ele pode cair (só nas seções que o aceitam), com o indicador.
 */
/** Arraste em andamento: o bloco, o fantasma (posição na página e HTML), os encaixes e o escolhido. */
export interface LandingDragView {
    block: LandingBlock;
    ghost: {
        left: number;
        top: number;
        width: number;
        html: string;
        snapped: boolean;
    };
    candidates: DropCandidate[];
    target: DropCandidate | null;
}
export declare const dropId: (target: DropTarget) => string;
export declare const parseDropId: (id: string) => DropTarget | null;
export declare function StructureLayer({ rects, scale, dragging, onAdd }: {
    rects: FrameRects;
    scale: number;
    dragging: LandingDragView | null;
    onAdd(target: LibraryTarget): void;
}): import("react").JSX.Element | null;
