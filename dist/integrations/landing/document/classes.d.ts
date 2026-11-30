import { type LandingBlock, type LandingDocument, type LandingKitModel, type LandingSection } from "./definition";
/**
 * Classes que o documento gera (módulo PURO). O renderizador usa estas funções e o compilador de CSS usa
 * `landingDocumentClasses`: as duas listas são, por construção, as mesmas.
 */
export declare function sectionPaddingClasses(section: LandingSection): string[];
/** Contêiner dos blocos: pilha (cada bloco recebe o espaço de cima) ou grade (colunas com `gap`). */
export declare function sectionLayoutClasses(section: LandingSection): string[];
/** Classes do invólucro de cada bloco: espaço antes/depois (ou o espaço da seção, na pilha) e colunas na grade. */
export declare function blockWrapperClasses(section: LandingSection, block: LandingBlock, index: number, ownLayout?: boolean): string[];
export declare function blockTextClasses(block: LandingBlock): string[];
/** Classes usadas no HTML de um slot. */
export declare function htmlClassNames(html: string): string[];
/** Classes fixas do renderizador (já estão no CSS do app, que varre a biblioteca): não entram no CSS gerado. */
export declare const LANDING_STATIC_CLASSES: ReadonlySet<string>;
export interface LandingDocumentClasses {
    /** Todas as classes (tokens + slots), sem repetição. */
    all: string[];
    /** Classes dos tokens escolhidos no editor (espaçamento, colunas, estilo de texto). */
    tokens: string[];
    /** Só as classes escritas nos slots (as que podem não existir). */
    slots: string[];
}
export declare function landingDocumentClasses(doc: LandingDocument, model?: Pick<LandingKitModel, "secoes">): LandingDocumentClasses;
