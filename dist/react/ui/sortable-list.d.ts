import { type ReactNode } from "react";
/** Acima desta quantidade a lista é virtualizada (só as linhas visíveis ficam no DOM). */
export declare const SORTABLE_VIRTUALIZE_ABOVE = 50;
export interface DragHandleProps {
    /** Alça de arrastar pronta (botão com ícone e nome acessível). */
    handle: ReactNode;
    isDragging: boolean;
}
export interface SortableListProps<T> {
    items: readonly T[];
    getId: (item: T) => string;
    /** Lista completa de ids na nova ordem, depois de soltar. */
    onReorder: (ids: string[]) => void;
    renderItem: (item: T, drag: DragHandleProps) => ReactNode;
    /** Sem arrastar: a alça fica apagada e inerte. */
    disabled?: boolean;
    /** Nome da lista para leitor de tela. */
    label: string;
    /** Nome acessível da alça do item. */
    handleLabel: (item: T) => string;
    /** Dica ao passar o mouse na alça habilitada. */
    handleTooltip?: string;
    className?: string;
    virtualizeAbove?: number;
    /** Altura estimada de cada linha (px), com o espaço entre elas; a real é medida. */
    estimatedRowHeight?: number;
}
/**
 * Lista vertical que se reordena arrastando pela alça (dnd-kit; teclado: Espaço na alça e setas). Controlada: quem usa
 * aplica a nova ordem ao receber `onReorder`. Acima de `virtualizeAbove` itens vira uma área rolável virtualizada.
 */
export declare function SortableList<T>({ items, getId, onReorder, renderItem, disabled, label, handleLabel, handleTooltip, className, virtualizeAbove, estimatedRowHeight }: SortableListProps<T>): import("react").JSX.Element;
