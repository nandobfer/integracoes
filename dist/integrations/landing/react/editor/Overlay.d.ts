import type { FrameRects } from "./frame-geometry";
/**
 * Camadas do editor DENTRO da prévia (coordenadas da página, então acompanham zoom e rolagem): dica tracejada nos
 * editáveis ("Mostrar editáveis"), contorno com rótulo ao passar o mouse e o contorno da seleção com o botão de ações.
 * Tudo marcado com `data-landing-ui` (cliques aqui não são tratados como cliques na página).
 */
export interface LandingHover {
    blockId: string | null;
    field: string | null;
    sectionId: string | null;
}
export declare function EditorOverlay({ rects, hover, scale, onOpenMenu }: {
    rects: FrameRects;
    hover: LandingHover;
    scale: number;
    onOpenMenu(target: {
        blockId?: string;
        sectionId?: string;
    }, point: {
        x: number;
        y: number;
    }): void;
}): import("react").JSX.Element | null;
