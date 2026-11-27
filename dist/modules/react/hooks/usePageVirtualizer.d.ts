import * as _tanstack_react_virtual from '@tanstack/react-virtual';
import * as React from 'react';

/**
 * Id da área que rola as páginas (o `<main>` do `AppShell`). Listas longas rolam por ela, não por
 * um container próprio com altura máxima.
 */
declare const APP_SCROLL_CONTAINER_ID = "main-content";
declare function getAppScrollContainer(): HTMLElement | null;
interface PageVirtualizerOptions {
    count: number;
    estimateSize: number;
    overscan?: number;
    /** Altura de tela usada antes da primeira medição (e em testes, sem layout). */
    initialHeight?: number;
}
/**
 * Virtualização de uma lista que rola com a página (`#main-content`): mede a posição da lista dentro
 * da área de rolagem (`scrollMargin`, recalculada quando o conteúdo acima muda de altura — ex.:
 * filtros abrindo) e informa se o topo da lista já passou (`stuck`, para sombra do cabeçalho fixo).
 * Prenda `anchorRef` no elemento que envolve a lista.
 */
declare function usePageVirtualizer({ count, estimateSize, overscan, initialHeight }: PageVirtualizerOptions): {
    anchorRef: React.RefObject<HTMLDivElement | null>;
    virtualizer: _tanstack_react_virtual.ReactVirtualizer<HTMLElement, Element>;
    items: _tanstack_react_virtual.VirtualItem[];
    padTop: number;
    padBottom: number;
    stuck: boolean;
};

export { APP_SCROLL_CONTAINER_ID, getAppScrollContainer, usePageVirtualizer };
