import { type ComponentType, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import { type LandingBlock, type LandingBlockMotion, type LandingDocument, type LandingKitModel, type LandingPageMotion, type LandingSection, type LandingSectionMotion } from "./document/definition";
export { landingVisibleHref } from "./document/rules";
export { landingSizeClassName } from "./document/classes";
export { sizeClasses } from "./document/tokens";
/**
 * Renderizador do documento por blocos (`/landing/render`): o MESMO na página pública (HTML do servidor, indexável) e
 * na prévia do editor. O visual vem do kit do app (`LandingKitView`): a página, cada tipo de seção e cada tipo de
 * bloco. Fora do editor não há marcação extra; dentro dele, a ponte do editor (`LandingEditorBridgeContext`) marca
 * seções, blocos e campos (`data-landing-*`) e transforma o texto clicado em edição no próprio lugar.
 */
export interface LandingBlockRenderProps<X = unknown> {
    block: LandingBlock;
    section: LandingSection;
    document: LandingDocument;
    model: LandingKitModel;
    /** Contexto do app (ex.: sessão e logos). */
    context: X;
    /** Classes do estilo de texto escolhido no editor (aplique no texto principal; vazias = o do componente). */
    textClassName: string;
}
export interface LandingSectionRenderProps<X = unknown> {
    section: LandingSection;
    document: LandingDocument;
    model: LandingKitModel;
    context: X;
    /** Atributos da raiz da seção (marcação do editor). Espalhe no elemento raiz. */
    rootProps: HTMLAttributes<HTMLElement> & Record<`data-${string}`, string | undefined>;
    /** Respiro de cima/baixo escolhido no editor (vazio = o do componente). Aplique na raiz depois das suas classes. */
    paddingClassName: string;
    /** Blocos já no arranjo da seção (pilha ou grade). */
    blocks: ReactNode;
    /** Blocos um a um, para seções que posicionam cada um (topo, rodapé). */
    items: {
        block: LandingBlock;
        node: ReactNode;
    }[];
    /** Âncora da seção no menu (`id`): toda seção, com o menu do kit; senão, só as que têm nome no menu. */
    anchorId: string | null;
}
/** Movimento da página com os padrões (`null` = padrão do componente). */
export declare const landingPageMotion: (document: LandingDocument) => LandingPageMotion;
export declare const landingSectionMotion: (section: LandingSection) => LandingSectionMotion;
export declare const landingBlockMotion: (block: LandingBlock) => LandingBlockMotion;
/** As animações da página estão ligadas? (só `false` desliga). */
export declare const landingMotionEnabled: (document: LandingDocument) => boolean;
export interface LandingPageRenderProps<X = unknown> {
    document: LandingDocument;
    context: X;
    /** Todas as seções, na ordem. */
    children: ReactNode;
    /** As mesmas seções uma a uma (ex.: topo e rodapé fora do `<main>`). */
    parts: {
        section: LandingSection;
        node: ReactNode;
    }[];
}
/** Visual do kit do app (cliente). Seção sem componente usa a seção genérica; bloco sem componente não aparece. */
export interface LandingKitView<X = unknown> {
    Page: ComponentType<LandingPageRenderProps<X>>;
    sections: Readonly<Record<string, ComponentType<LandingSectionRenderProps<X>>>>;
    blocks: Readonly<Record<string, ComponentType<LandingBlockRenderProps<X>>>>;
    /** Divisória desenhada ANTES de uma seção (ex.: filete duplo entre as seções do meio). */
    Separator?: ComponentType<{
        section: LandingSection;
    }>;
    separatorBefore?(section: LandingSection, index: number, document: LandingDocument): boolean;
}
export declare function defineLandingView<X>(view: LandingKitView<X>): LandingKitView<X>;
export interface LandingEditorBridge {
    /** O campo está em edição no próprio lugar? */
    isEditing(blockId: string, field: string): boolean;
    onFieldInput(blockId: string, field: string, text: string): void;
    /** Enter (ou saída do campo): confirma. */
    onFieldCommit(blockId: string, field: string, text: string): void;
    /** Esc: cancela e volta ao texto anterior. */
    onFieldCancel(blockId: string, field: string): void;
    /** Seção escondida: o editor mostra uma faixa no lugar (o visitante não a vê). */
    HiddenSection: ComponentType<{
        section: LandingSection;
    }>;
    /** Slot vazio ou com erro: área marcada, só no editor. */
    SlotPlaceholder: ComponentType<{
        block: LandingBlock;
        error: string | null;
    }>;
    /** Muda quando o editor pede "Tocar de novo" num bloco ou seção: o elemento remonta e a animação toca outra vez. */
    replayKey?(id: string): number;
}
export declare const LandingEditorBridgeContext: import("react").Context<LandingEditorBridge | null>;
export declare const useLandingEditorBridge: () => LandingEditorBridge | null;
/** Bloco sendo renderizado (para `LandingText`). */
export declare const useLandingBlock: () => LandingBlock | null;
export interface LandingTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
    as?: ElementType;
    /** Caminho do campo dentro do conteúdo do bloco (`titulo`, `itens.#id.texto`). */
    field: string;
    value: string;
}
/** Texto de um campo do bloco: na página, só o texto; no editor, marcado e editável no próprio lugar. */
export declare function LandingText({ as: Tag, field, value, ...rest }: LandingTextProps): import("react").JSX.Element;
export declare const slotIsEmpty: (block: LandingBlock) => boolean;
export interface LandingDocumentViewProps<X> {
    model: LandingKitModel;
    view: LandingKitView<X>;
    document: LandingDocument;
    context: X;
}
/** Página inteira a partir do documento. Seções escondidas não aparecem (no editor, viram uma faixa). */
export declare function LandingDocumentView<X>({ model, view, document, context }: LandingDocumentViewProps<X>): import("react").JSX.Element;
/** Itens do menu do topo: as seções visíveis com nome no menu, na ordem da página. */
export declare function landingNavItems(model: LandingKitModel, document: LandingDocument): {
    id: string;
    label: string;
    href: string;
}[];
