import type { LandingBlock } from "../../document/definition";
import type { FrameRects } from "./frame-geometry";
import type { LibraryTarget } from "./BlockLibrary";
/**
 * Os botões ficam nas pontas (elementos à direita, seções à esquerda) para não cobrir os puxadores de espaçamento, que
 * ficam no centro das bordas.
 *
 * Estrutura na prévia (dentro do iframe): botões "Adicionar" entre os blocos da seção em foco e entre as seções, e,
 * durante o arraste de um bloco, as faixas onde ele pode cair (só nas seções que o aceitam), com o indicador.
 */
export interface DropTarget {
    sectionId: string;
    index: number;
}
export declare const dropId: (target: DropTarget) => string;
export declare const parseDropId: (id: string) => DropTarget | null;
export declare function StructureLayer({ rects, scale, dragging, onAdd }: {
    rects: FrameRects;
    scale: number;
    dragging: LandingBlock | null;
    onAdd(target: LibraryTarget): void;
}): import("react").JSX.Element | null;
