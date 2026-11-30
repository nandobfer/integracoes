"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PresenceContext } from "framer-motion";
/**
 * Prévia num iframe da MESMA origem, desenhada pela mesma árvore React (portal no `body` do iframe): media queries e o
 * topo `fixed` reagem à largura do aparelho escolhido (Desktop 1440 px, Celular 390 px). Os estilos da página (links e
 * `<style>` do `<head>`) e os atributos do `<html>` (modo Claro/Escuro) são espelhados; o CSS do rascunho entra num
 * `<style>` próprio. O zoom é `transform: scale()` no quadro; a página rola dentro do iframe.
 */
export const LANDING_DEVICE_WIDTH = { desktop: 1440, celular: 390 };
export const LANDING_ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5];
const FRAME_DOC = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>';
/**
 * Estilo do editor dentro da prévia: marcação da edição no próprio lugar. As animações da página rodam como no ar
 * (MON-5, 30/11/2026: o dono pediu o mesmo movimento na prévia, com um switch para pausar).
 */
export const EDITOR_CSS = `
html{scroll-behavior:auto!important}
body{margin:0}
[data-landing-editing]{outline:2px solid var(--primary);outline-offset:3px;border-radius:2px;cursor:text;min-width:1ch;white-space:pre-wrap}
[data-landing-editable-mode] [data-landing-field]{cursor:text}
`;
/**
 * Animações pausadas (switch "Animações" desligado): o que o kit marca com `data-landing-motion` fica no estado final,
 * sem transição nem animação CSS, e o que anima em laço (`data-landing-motion="loop"`) some.
 */
export const MOTION_OFF_CSS = `
[data-landing-motion]{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}
[data-landing-motion="loop"]{display:none!important}
`;
const PADDING = 24;
/** Escala vigente: "Ajustar à largura" cabe na largura disponível (sem passar de 100%). */
export function previewScale(zoom, device, availableWidth) {
    if (zoom !== "ajustar")
        return zoom;
    const width = LANDING_DEVICE_WIDTH[device];
    return Math.max(0.2, Math.min(1, (availableWidth - PADDING * 2) / width));
}
function mirrorHead(target) {
    const clones = new Map();
    const add = (node) => {
        if (!(node instanceof HTMLLinkElement && node.rel === "stylesheet") && !(node instanceof HTMLStyleElement))
            return;
        const clone = node.cloneNode(true);
        clones.set(node, clone);
        target.head.appendChild(clone);
    };
    document.head.querySelectorAll('link[rel="stylesheet"], style').forEach(add);
    const observer = new MutationObserver((records) => {
        for (const record of records) {
            record.addedNodes.forEach(add);
            record.removedNodes.forEach((node) => {
                const clone = clones.get(node);
                if (clone)
                    clone.parentNode?.removeChild(clone);
                clones.delete(node);
            });
            if (record.type === "characterData" || (record.type === "childList" && record.target instanceof HTMLStyleElement)) {
                const owner = record.target instanceof HTMLStyleElement ? record.target : record.target.parentNode;
                const clone = owner ? clones.get(owner) : undefined;
                if (owner && clone)
                    clone.textContent = owner.textContent;
            }
        }
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
}
function mirrorRootAttributes(target) {
    const copy = () => {
        const source = document.documentElement;
        const root = target.documentElement;
        for (const name of ["class", "style", "data-theme", "data-mode"]) {
            const value = source.getAttribute(name);
            if (value === null)
                root.removeAttribute(name);
            else
                root.setAttribute(name, value);
        }
    };
    copy();
    const observer = new MutationObserver(copy);
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
}
export function PreviewFrame({ device, zoom, css, bodyClassName, onDocument, onScale, editableMode, motion = true, label, children }) {
    const containerRef = useRef(null);
    const iframeRef = useRef(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [doc, setDoc] = useState(null);
    useLayoutEffect(() => {
        const element = containerRef.current;
        if (!element)
            return;
        const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe)
            return;
        let cleanup = [];
        const setup = () => {
            const frameDoc = iframe.contentDocument;
            if (!frameDoc?.body)
                return;
            cleanup.forEach((fn) => fn());
            const editorStyle = frameDoc.createElement("style");
            editorStyle.setAttribute("data-landing-editor", "");
            editorStyle.textContent = EDITOR_CSS;
            frameDoc.head.appendChild(editorStyle);
            cleanup = [mirrorHead(frameDoc), mirrorRootAttributes(frameDoc), () => editorStyle.remove()];
            setDoc(frameDoc);
        };
        if (iframe.contentDocument?.readyState === "complete" && iframe.contentDocument.body)
            setup();
        iframe.addEventListener("load", setup);
        return () => {
            iframe.removeEventListener("load", setup);
            cleanup.forEach((fn) => fn());
            setDoc(null);
        };
    }, []);
    useEffect(() => {
        onDocument?.(doc);
    }, [doc, onDocument]);
    useEffect(() => {
        if (!doc)
            return;
        let style = doc.getElementById("landing-draft-css");
        if (!style) {
            style = doc.createElement("style");
            style.id = "landing-draft-css";
            doc.head.appendChild(style);
        }
        style.textContent = css;
    }, [doc, css]);
    useEffect(() => {
        if (!doc || motion)
            return;
        const style = doc.createElement("style");
        style.setAttribute("data-landing-motion-off", "");
        style.textContent = MOTION_OFF_CSS;
        doc.head.appendChild(style);
        return () => style.remove();
    }, [doc, motion]);
    useEffect(() => {
        if (!doc)
            return;
        doc.body.className = bodyClassName ?? "";
        if (editableMode)
            doc.body.setAttribute("data-landing-editable-mode", "");
        else
            doc.body.removeAttribute("data-landing-editable-mode");
    }, [doc, bodyClassName, editableMode]);
    const width = LANDING_DEVICE_WIDTH[device];
    const scale = previewScale(zoom, device, size.width);
    const frameHeight = Math.max(200, (size.height - PADDING) / scale);
    useEffect(() => {
        onScale?.(scale);
    }, [scale, onScale]);
    return (_jsxs("div", { ref: containerRef, className: "relative h-full min-h-0 w-full overflow-x-auto overflow-y-hidden bg-muted/40", "data-testid": "landing-preview-container", children: [_jsx("div", { className: "mx-auto", style: { width: width * scale, height: frameHeight * scale, marginTop: PADDING / 2 }, children: _jsx("iframe", { ref: iframeRef, title: label, srcDoc: FRAME_DOC, "data-testid": "landing-preview-frame", "data-device": device, className: "block origin-top-left rounded-sm border border-border bg-background shadow-sm", style: { width, height: frameHeight, transform: `scale(${scale})` } }) }), doc && createPortal(_jsx(PresenceContext.Provider, { value: null, children: children }), doc.body)] }));
}
