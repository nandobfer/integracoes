"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorState } from "../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { Skeleton } from "../../../../react/ui/skeleton.js";
import { cn } from "../../../../react/lib/utils.js";
import { LandingDocumentView, LandingEditorBridgeContext } from "../../render.js";
import { useLandingEditorState } from "./api.js";
import { LandingEditorProvider, useLandingEditor } from "./controller.js";
import { ElementMenu } from "./ElementMenu.js";
import { useFrameRects } from "./frame-geometry.js";
import { EditorOverlay } from "./Overlay.js";
import { PreviewFrame } from "./PreviewFrame.js";
import { DiscardDialog, PublishDialog } from "./PublishDialog.js";
import { SidePanel } from "./SidePanel.js";
import { Toolbar } from "./Toolbar.js";
/**
 * Editor da Landing Page: a área principal é a PRÓPRIA página renderizada (o rascunho, ou a vigente para quem só vê),
 * com zoom, Desktop/Celular, destaque dos editáveis, edição no próprio lugar, menu de ações e desfazer/refazer. O
 * painel auxiliar fica ao lado. Links e botões da prévia não navegam.
 */
const NO_HOVER = { blockId: null, field: null, sectionId: null };
/** Elemento do evento. Sem `instanceof`: os nós da prévia são de OUTRA janela (o iframe), com outras classes `Element`. */
export const eventElement = (target) => {
    const node = target;
    if (!node || typeof node.nodeType !== "number")
        return null;
    return node.nodeType === 1 ? node : node.parentElement;
};
const closest = (target, selector) => eventElement(target)?.closest(selector) ?? null;
function hoverOf(target) {
    if (closest(target, "[data-landing-ui]"))
        return NO_HOVER;
    const block = closest(target, "[data-landing-block]");
    const field = closest(target, "[data-landing-field]");
    const section = closest(target, "[data-landing-section]");
    return { blockId: block?.dataset.landingBlock ?? null, field: field && block?.contains(field) ? (field.dataset.landingField ?? null) : null, sectionId: section?.dataset.landingSection ?? null };
}
const isTyping = (target) => {
    const element = eventElement(target);
    return Boolean(element && (element.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)));
};
/** Esqueleto com a forma da página (topo, início e três cartões) enquanto a prévia carrega. */
export function LandingPreviewSkeleton() {
    return (_jsxs("div", { className: "flex h-full flex-col gap-6 p-6", "aria-label": "Carregando a pr\u00E9via", role: "status", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx(Skeleton, { className: "h-8 w-32" }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Skeleton, { className: "h-8 w-24" }), _jsx(Skeleton, { className: "h-8 w-24" })] })] }), _jsx(Skeleton, { className: "h-64 w-full" }), _jsxs("div", { className: "grid grid-cols-3 gap-4", children: [_jsx(Skeleton, { className: "h-32" }), _jsx(Skeleton, { className: "h-32" }), _jsx(Skeleton, { className: "h-32" })] })] }));
}
function EditorLayout() {
    const editor = useLandingEditor();
    const [frameDoc, setFrameDoc] = useState(null);
    const [scale, setScale] = useState(1);
    const [hover, setHover] = useState(NO_HOVER);
    const [menu, setMenu] = useState(null);
    const [fullscreen, setFullscreen] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [discarding, setDiscarding] = useState(false);
    const rects = useFrameRects(frameDoc, editor.doc);
    const editorRef = useRef(editor);
    editorRef.current = editor;
    const scaleRef = useRef(scale);
    scaleRef.current = scale;
    const shortcutRef = useRef(() => undefined);
    shortcutRef.current = handleShortcut;
    // Cliques, botão direito e passagem do mouse dentro da prévia: nada navega; o editor decide o que fazer.
    useEffect(() => {
        if (!frameDoc)
            return;
        const frameWindow = frameDoc.defaultView;
        let pending = null;
        let frame = 0;
        const onPointerMove = (event) => {
            pending = hoverOf(event.target);
            if (frame || !frameWindow)
                return;
            frame = frameWindow.requestAnimationFrame(() => {
                frame = 0;
                const next = pending ?? NO_HOVER;
                setHover((previous) => (previous.blockId === next.blockId && previous.field === next.field && previous.sectionId === next.sectionId ? previous : next));
            });
        };
        const onLeave = () => setHover(NO_HOVER);
        const onClick = (event) => {
            if (closest(event.target, "[data-landing-ui]") || closest(event.target, "[data-landing-editing]"))
                return;
            event.preventDefault();
            event.stopPropagation();
            const current = editorRef.current;
            setMenu(null);
            if (!current.canEdit)
                return;
            const target = hoverOf(event.target);
            if (target.blockId) {
                const found = current.doc.secoes.flatMap((section) => section.blocos).find((block) => block.id === target.blockId);
                if (target.field && found && !current.model.blocos[found.tipo]?.somenteLeitura)
                    current.startEditing(target.blockId, target.field);
                else
                    current.select({ kind: "block", id: target.blockId });
                current.setPanelTab(current.panelTab === "pagina" || current.panelTab === "historico" ? "elemento" : current.panelTab);
            }
            else if (target.sectionId) {
                current.select({ kind: "section", id: target.sectionId });
                current.setPanelTab("elemento");
            }
            else
                current.select(null);
        };
        const onContextMenu = (event) => {
            if (closest(event.target, "[data-landing-editing]"))
                return;
            event.preventDefault();
            const current = editorRef.current;
            if (!current.canEdit)
                return;
            const target = hoverOf(event.target);
            if (!target.blockId && !target.sectionId)
                return;
            current.select(target.blockId ? { kind: "block", id: target.blockId } : { kind: "section", id: target.sectionId });
            const outer = frameDoc.defaultView?.frameElement?.getBoundingClientRect();
            setMenu({ ...(target.blockId ? { blockId: target.blockId } : { sectionId: target.sectionId }), point: { x: (outer?.left ?? 0) + event.clientX * scaleRef.current, y: (outer?.top ?? 0) + event.clientY * scaleRef.current } });
        };
        const block = (event) => {
            if (closest(event.target, "[data-landing-ui]"))
                return;
            event.preventDefault();
            event.stopPropagation();
        };
        const onKeyDown = (event) => shortcutRef.current(event);
        frameDoc.addEventListener("pointermove", onPointerMove);
        frameDoc.documentElement.addEventListener("pointerleave", onLeave);
        frameDoc.addEventListener("click", onClick, true);
        frameDoc.addEventListener("auxclick", block, true);
        frameDoc.addEventListener("submit", block, true);
        frameDoc.addEventListener("contextmenu", onContextMenu, true);
        frameDoc.addEventListener("keydown", onKeyDown);
        return () => {
            if (frame && frameWindow)
                frameWindow.cancelAnimationFrame(frame);
            frameDoc.removeEventListener("pointermove", onPointerMove);
            frameDoc.documentElement.removeEventListener("pointerleave", onLeave);
            frameDoc.removeEventListener("click", onClick, true);
            frameDoc.removeEventListener("auxclick", block, true);
            frameDoc.removeEventListener("submit", block, true);
            frameDoc.removeEventListener("contextmenu", onContextMenu, true);
            frameDoc.removeEventListener("keydown", onKeyDown);
        };
    }, [frameDoc]);
    // Ctrl+Z / Ctrl+Shift+Z (fora de campos de texto, onde vale o desfazer do próprio campo) e Esc (sai da seleção).
    function handleShortcut(event) {
        const current = editorRef.current;
        if (!current.canEdit || isTyping(event.target))
            return;
        const mod = event.ctrlKey || event.metaKey;
        if (mod && event.key.toLowerCase() === "z") {
            event.preventDefault();
            if (event.shiftKey)
                current.redo();
            else
                current.undo();
        }
        else if (mod && event.key.toLowerCase() === "y") {
            event.preventDefault();
            current.redo();
        }
        else if (event.key === "Escape" && current.selection)
            current.select(null);
    }
    useEffect(() => {
        const listener = (event) => shortcutRef.current(event);
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, []);
    const openMenu = useCallback((target, point) => setMenu({ ...target, point }), []);
    const others = [];
    return (_jsxs("div", { className: cn("flex flex-col overflow-hidden bg-card", fullscreen ? "fixed inset-0 z-50" : "h-[calc(100dvh-11rem)] min-h-[560px] rounded-lg border"), "data-testid": "landing-editor", children: [_jsx(Toolbar, { scale: scale, fullscreen: fullscreen, onFullscreen: () => setFullscreen((value) => !value), onPublish: () => setPublishing(true), onDiscard: () => setDiscarding(true) }), _jsxs("div", { className: "flex min-h-0 flex-1 flex-col lg:flex-row", children: [_jsxs("div", { className: "relative min-h-0 min-w-0 flex-1", children: [_jsxs(PreviewFrame, { device: editor.device, zoom: editor.zoom, css: editor.css, bodyClassName: editor.options.previewClassName, onDocument: setFrameDoc, onScale: setScale, editableMode: editor.canEdit, label: editor.canEdit ? "Prévia editável do rascunho" : "Prévia da versão vigente", children: [_jsx(LandingEditorBridgeContext.Provider, { value: editor.bridge, children: _jsx(LandingDocumentView, { model: editor.model, view: editor.options.view, document: editor.doc, context: editor.previewContext }) }), _jsx(EditorOverlay, { rects: rects, hover: hover, scale: scale, onOpenMenu: openMenu })] }), !frameDoc && (_jsx("div", { className: "absolute inset-0 bg-background", children: _jsx(LandingPreviewSkeleton, {}) }))] }), _jsx("div", { className: "h-[45%] min-h-0 shrink-0 border-t lg:h-auto lg:w-80 lg:border-t-0 xl:w-96", children: _jsx(SidePanel, {}) })] }), _jsx(ElementMenu, { target: menu, onClose: () => setMenu(null) }), editor.canEdit && _jsx(PublishDialog, { open: publishing, onOpenChange: setPublishing, others: others }), editor.canEdit && _jsx(DiscardDialog, { open: discarding, onOpenChange: setDiscarding, others: others })] }));
}
/** Tela do editor (estado do servidor → provider → layout), com carregando, erro e "Tentar novamente". */
export function LandingEditorScreen({ options }) {
    const query = useLandingEditorState();
    if (query.isLoading)
        return (_jsx("div", { className: "h-[calc(100dvh-11rem)] min-h-[560px] rounded-lg border", children: _jsx(LandingPreviewSkeleton, {}) }));
    if (query.isError || !query.data)
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a p\u00E1gina de apresenta\u00E7\u00E3o", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() });
    return (_jsx(LandingEditorProvider, { options: options, state: query.data, children: _jsx(EditorLayout, {}) }));
}
