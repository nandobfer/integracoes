/**
 * Geometria da prévia (dentro do iframe): retângulos de seções e blocos em coordenadas da PÁGINA (somam a rolagem),
 * remedidos a cada rolagem, mudança de tamanho ou de conteúdo (um quadro por vez).
 */
export interface PageRect {
    left: number;
    top: number;
    width: number;
    height: number;
}
export interface FrameRects {
    blocks: Map<string, PageRect>;
    sections: Map<string, PageRect>;
    page: {
        width: number;
        height: number;
        scrollY: number;
        viewportHeight: number;
    };
}
export declare function pageRect(element: Element): PageRect;
export declare function measureFrame(doc: Document): FrameRects;
/** Retângulos atualizados da prévia. `version` força remedir (documento mudou). */
export declare function useFrameRects(doc: Document | null, version: unknown): FrameRects;
