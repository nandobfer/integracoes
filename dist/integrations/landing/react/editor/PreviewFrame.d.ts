import { type ReactNode } from "react";
import type { LandingDevice } from "../../document/tokens";
/**
 * Prévia num iframe da MESMA origem, desenhada pela mesma árvore React (portal no `body` do iframe): media queries e o
 * topo `fixed` reagem à largura do aparelho escolhido (Desktop 1440 px, Celular 390 px). Os estilos da página (links e
 * `<style>` do `<head>`) e os atributos do `<html>` (modo Claro/Escuro) são espelhados; o CSS do rascunho entra num
 * `<style>` próprio. O zoom é `transform: scale()` no quadro; a página rola dentro do iframe.
 */
export declare const LANDING_DEVICE_WIDTH: Record<LandingDevice, number>;
export declare const LANDING_ZOOM_LEVELS: readonly [0.5, 0.75, 1, 1.25, 1.5];
export type LandingZoom = "ajustar" | (typeof LANDING_ZOOM_LEVELS)[number];
/**
 * Estilo do editor dentro da prévia: marcação da edição no próprio lugar. As animações da página rodam como no ar
 * (MON-5, 30/11/2026: o dono pediu o mesmo movimento na prévia, com um switch para pausar).
 */
export declare const EDITOR_CSS = "\nhtml{scroll-behavior:auto!important}\nbody{margin:0}\n[data-landing-editing]{outline:2px solid var(--primary);outline-offset:3px;border-radius:2px;cursor:text;min-width:1ch;white-space:pre-wrap}\n[data-landing-editable-mode] [data-landing-field]{cursor:text}\n";
/**
 * Animações pausadas (switch "Animações" desligado): o que o kit marca com `data-landing-motion` fica no estado final,
 * sem transição nem animação CSS, e o que anima em laço (`data-landing-motion="loop"`) some.
 */
export declare const MOTION_OFF_CSS = "\n[data-landing-motion]{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}\n[data-landing-motion=\"loop\"]{display:none!important}\n";
/** Escala vigente: "Ajustar à largura" cabe na largura disponível (sem passar de 100%). */
export declare function previewScale(zoom: LandingZoom, device: LandingDevice, availableWidth: number): number;
export interface PreviewFrameProps {
    device: LandingDevice;
    zoom: LandingZoom;
    /** CSS compilado do documento (tokens e slots). */
    css: string;
    /** Classes do `<body>` da prévia (ex.: variáveis das fontes). */
    bodyClassName?: string;
    /** Documento do iframe pronto (listeners do editor). */
    onDocument?(doc: Document | null): void;
    /** Escala vigente (camadas fora do quadro). */
    onScale?(scale: number): void;
    editableMode: boolean;
    /** Animações da página ligadas (padrão) ou pausadas (`MOTION_OFF_CSS`). */
    motion?: boolean;
    label: string;
    children: ReactNode;
}
export declare function PreviewFrame({ device, zoom, css, bodyClassName, onDocument, onScale, editableMode, motion, label, children }: PreviewFrameProps): import("react").JSX.Element;
