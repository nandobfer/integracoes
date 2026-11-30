import type { LandingBlock } from "../../document/model";
import type { FrameRects } from "./frame-geometry";
import type { LibraryTarget } from "./BlockLibrary";
/**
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
