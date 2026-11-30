import { type LandingBlock, type LandingDocument, type LandingKitModel, type LandingSection } from "./definition";
/**
 * Regras da página que o schema de cada bloco não enxerga sozinho (módulo PURO): ids únicos, seções obrigatórias,
 * posição fixa do topo e do rodapé, seções únicas, blocos aceitos em cada seção e o nome no menu. As mesmas regras
 * valem no editor (antes de enviar), na API (antes de gravar), na publicação e para os agentes de IA.
 */
export interface LandingProblem {
    path: (string | number)[];
    message: string;
}
/** Blocos que uma seção aceita. */
export declare function blockAllowedIn(model: LandingKitModel, sectionType: string, blockType: string): boolean;
export declare function landingDocumentProblems(model: LandingKitModel, doc: LandingDocument): LandingProblem[];
/** Avisos que não impedem publicar (ex.: sem nenhum botão de sessão a página fica sem acesso ao login). */
export declare function landingDocumentWarnings(model: LandingKitModel, doc: LandingDocument): string[];
export declare const LANDING_NO_SESSION_WARNING = "A p\u00E1gina fica sem nenhum bot\u00E3o de sess\u00E3o: quem visita n\u00E3o ter\u00E1 acesso ao login.";
export declare function countSessionBlocks(model: LandingKitModel, doc: LandingDocument): number;
export interface LandingBlockLocation {
    section: LandingSection;
    sectionIndex: number;
    block: LandingBlock;
    blockIndex: number;
}
export declare function findBlock(doc: LandingDocument, blockId: string): LandingBlockLocation | null;
export declare function findSection(doc: LandingDocument, sectionId: string): {
    section: LandingSection;
    index: number;
} | null;
/** Seção removível? (obrigatórias não). */
export declare function sectionRemovable(model: LandingKitModel, section: LandingSection): boolean;
/** Seção que pode mudar de lugar? (as de posição fixa não). */
export declare function sectionMovable(model: LandingKitModel, section: LandingSection): boolean;
export declare const isSlotBlock: (block: Pick<LandingBlock, "tipo">) => boolean;
/** Rótulo curto do elemento (contorno, menu, travas): "Título · Início". */
export declare function blockLabel(model: LandingKitModel, doc: LandingDocument, blockId: string): string;
export declare function sectionLabel(model: LandingKitModel, section: LandingSection): string;
