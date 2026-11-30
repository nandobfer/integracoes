/**
 * Ações de um elemento (botão direito na prévia ou "⋯" da seleção): editar, estilo, mover, duplicar e remover — só
 * as que a regra permite. O menu fica FORA do quadro com zoom (no documento do painel), na posição do clique.
 */
export interface ElementMenuTarget {
    blockId?: string;
    sectionId?: string;
    point: {
        x: number;
        y: number;
    };
}
export declare function ElementMenu({ target, onClose, onAskAi }: {
    target: ElementMenuTarget | null;
    onClose(): void;
    onAskAi?(blockId: string, point: {
        x: number;
        y: number;
    }): void;
}): import("react").JSX.Element;
