import { type RefObject } from "react";
/** Ancestral rolável mais próximo (no dashboard, o `<main>` do `DashboardShell`). */
export declare function findScrollParent(element: HTMLElement | null): HTMLElement | null;
/** Altura visível do contêiner rolável descontando o padding vertical dele. */
export declare function visibleContentHeight(container: HTMLElement): number;
/**
 * Altura exata da área visível do contêiner rolável que envolve `ref` — acompanha resize da
 * janela e a entrada/saída dos tickers (via `ResizeObserver`). `undefined` até medir.
 */
export declare function useScrollViewportHeight(ref: RefObject<HTMLElement | null>, enabled?: boolean): number | undefined;
/**
 * Altura para um bloco preencher a área visível do contêiner rolável a partir do seu próprio topo.
 * A medida é estável (não muda com a rolagem) e nunca fica abaixo de `minHeight`, para o conteúdo
 * não colapsar quando o cabeçalho/filtros acima forem altos — nesse caso a própria página rola.
 * Acompanha o resize da janela e mudanças de altura do que está acima (via `ResizeObserver`). Mede antes da pintura:
 * o bloco nunca aparece com uma altura provisória.
 */
export declare function useFillViewportHeight(ref: RefObject<HTMLElement | null>, enabled?: boolean, minHeight?: number): number | undefined;
