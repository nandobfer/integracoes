import { RefObject } from 'react';

/** Seletor da área de conteúdo do dashboard (o `<motion.main>` do `DashboardShell`). */
declare const DASHBOARD_CONTENT_SELECTOR = "[data-dashboard-content]";
declare const MAXIMIZE_ENTER: {
    readonly duration: 0.22;
    readonly ease: "easeOut";
};
declare const MAXIMIZE_EXIT: {
    readonly duration: 0.16;
    readonly ease: "easeIn";
};
/** Camada do elemento maximizado (acima do conteúdo da página, abaixo de popovers e modais). */
declare const MAXIMIZED_Z_INDEX = 10;
interface FrameRect {
    top: number;
    left: number;
    width: number;
    height: number;
}
/**
 * Cabeçalho do celular (OPE-168), por cima do topo da área de conteúdo: o elemento maximizado começa
 * abaixo dele, para o cabeçalho não cobrir a barra do painel (com o botão de restaurar).
 */
declare const APP_HEADER_SELECTOR = "[data-app-header]";
/** Retângulo visível da área de conteúdo (abaixo do cabeçalho do celular), ou da janela quando fora do dashboard. */
declare function dashboardContentRect(doc?: Document): FrameRect;
/** Marca do elemento atualmente maximizado — restaurar só anima quem estava maximizado. */
declare const MAXIMIZED_ATTR = "data-maximized";
/**
 * Posiciona `el` exatamente sobre `rect` (coordenadas da janela) com `position: fixed`.
 *
 * Um ancestral com `transform` vira o containing block do `fixed` (ex.: o `<main>` durante a
 * animação de rota). Por isso posiciona em 0,0, mede onde o elemento realmente ficou e compensa
 * o deslocamento.
 *
 * A transição CSS do elemento é desligada: com uma transição ativa (ex.: classes `duration-*`,
 * com `transition-property: all`), a medição leria a posição ANTIGA e a compensação jogaria o
 * elemento para o lugar errado. As animações de entrada/saída são do framer-motion (opacidade/escala).
 */
declare function applyFrame(el: HTMLElement, rect: FrameRect): void;
/**
 * Maximiza o PRÓPRIO elemento sobre a área de conteúdo do dashboard, sem remontá-lo (o terminal
 * xterm mantém logs, busca e destaques). Sidebar e tickers continuam visíveis. Acompanha resize
 * da janela e do `<main>` (sidebar abrindo/fechando). Entrada e saída animadas com framer-motion
 * (fade + leve escala), imediatas com `prefers-reduced-motion`.
 */
declare function useMaximizedFrame(frameRef: RefObject<HTMLElement | null>, maximized: boolean): void;

export { APP_HEADER_SELECTOR, DASHBOARD_CONTENT_SELECTOR, type FrameRect, MAXIMIZED_ATTR, MAXIMIZED_Z_INDEX, MAXIMIZE_ENTER, MAXIMIZE_EXIT, applyFrame, dashboardContentRect, useMaximizedFrame };
