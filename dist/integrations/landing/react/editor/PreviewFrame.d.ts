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
    label: string;
    children: ReactNode;
}
export declare function PreviewFrame({ device, zoom, css, bodyClassName, onDocument, onScale, editableMode, label, children }: PreviewFrameProps): import("react").JSX.Element;
