import type { LandingBlock } from "../../document/definition";
/**
 * "Editar código" de um slot: HTML com classes do Tailwind numa caixa monoespaçada. O servidor sanitiza ao salvar e
 * recusa o que for proibido (script, on…, iframe, javascript:…), com o motivo; classes que não geram estilo aparecem
 * como aviso (a prévia recompila o CSS sozinha).
 */
export declare function SlotCodeDialog({ blockId, onClose }: {
    blockId: string | null;
    onClose(): void;
}): import("react").JSX.Element;
/** HTML do bloco como está desenhado na prévia, sem a marcação do editor (ponto de partida do slot). */
export declare function renderedBlockHtml(blockId: string): string;
/** Slot com o HTML atual do bloco (mesmo id e lugar). */
export declare function blockAsSlot(block: LandingBlock, html: string): LandingBlock;
