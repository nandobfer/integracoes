import type { LandingBlock, LandingBlockOrigin, LandingBlockSpacing, LandingDocument, LandingKitModel, LandingSection, LandingSectionSpacing } from "./definition";
/** Criação de blocos e seções e os valores "Padrão" (módulo PURO). */
export declare const emptyBlockSpacing: () => LandingBlockSpacing;
export declare const emptySectionSpacing: () => LandingSectionSpacing;
/** Bloco novo do tipo, com o conteúdo inicial da biblioteca (ou o informado). */
export declare function createLandingBlock(model: LandingKitModel, tipo: string, options?: {
    conteudo?: Record<string, unknown>;
    origem?: LandingBlockOrigin;
    id?: string;
}): LandingBlock;
/** Seção livre vazia (pilha, espaçamentos do componente). */
export declare function createLandingSection(tipo: string, blocos?: LandingBlock[], options?: {
    id?: string;
    rotuloMenu?: string | null;
}): LandingSection;
/** Cópia do bloco com ids novos (o dele e os dos itens das listas): "Duplicar". */
export declare function duplicateLandingBlock(block: LandingBlock): LandingBlock;
/** Espaçamento "Padrão" de um bloco: o do conteúdo de fábrica (ou o da seção, para blocos que não são de fábrica). */
export declare function factoryBlockSpacing(model: LandingKitModel, blockId: string): LandingBlockSpacing;
/** Espaçamento "Padrão" de uma seção (o de fábrica ou o do componente). */
export declare function factorySectionSpacing(model: LandingKitModel, sectionId: string): LandingSectionSpacing;
/**
 * Tipos de seção que ainda podem ser (re)adicionados: livres sempre; as únicas e as de posição fixa (topo, rodapé)
 * só se faltarem. As obrigatórias nunca saem, então nunca faltam.
 */
export declare function addableSectionTypes(model: LandingKitModel, doc: LandingDocument): string[];
/** Onde uma seção nova entra: as de posição fixa vão para o começo ou o fim; as outras, no ponto pedido. */
export declare function sectionInsertIndex(model: LandingKitModel, doc: LandingDocument, tipo: string, wanted: number): number;
