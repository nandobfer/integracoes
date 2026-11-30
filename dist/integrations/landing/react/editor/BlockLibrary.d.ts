/**
 * Biblioteca do editor: "Adicionar" dentro de uma seção (os blocos que cabem nela, no ponto escolhido) ou entre seções
 * (seção livre e as seções de fábrica que saíram da página). O bloco novo entra selecionado e com o painel aberto.
 */
export type LibraryTarget = {
    kind: "block";
    sectionId: string;
    index: number;
} | {
    kind: "section";
    index: number;
} | null;
export declare function BlockLibrary({ target, onClose }: {
    target: LibraryTarget;
    onClose(): void;
}): import("react").JSX.Element;
