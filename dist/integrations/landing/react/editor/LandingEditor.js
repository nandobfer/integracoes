"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { DndContext, KeyboardSensor, MeasuringStrategy, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { findBlock } from "../../document/rules.js";
import { BlockLibrary } from "./BlockLibrary.js";
import { dropCandidates, ghostTop, moveIndex, nearestDrop } from "./drag.js";
import { ResizeHandles } from "./ResizeHandles.js";
import { renderedBlockHtml } from "./SlotCodeDialog.js";
import { StructureLayer } from "./StructureLayer.js";
import { BlockAiPopover, LandingAiContext } from "./ai/BlockAiPopover.js";
import { ProposalBar } from "./ai/ProposalBar.js";
import { previewProposal, useLandingAi } from "./ai/useLandingAi.js";
import { ErrorState } from "../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { Skeleton } from "../../../../react/ui/skeleton.js";
import { cn } from "../../../../react/lib/utils.js";
import { useMediaQuery } from "../../../../react/hooks/useMediaQuery.js";
import { useFillViewportHeight } from "../../../../react/hooks/useScrollViewportHeight.js";
import { LandingDocumentView, LandingEditorBridgeContext } from "../../render.js";
import { useLandingEditorState } from "./api.js";
import { LandingEditorProvider, useLandingEditor } from "./controller.js";
import { ElementMenu } from "./ElementMenu.js";
import { useFrameRects } from "./frame-geometry.js";
import { EditorOverlay } from "./Overlay.js";
import { PreviewFrame } from "./PreviewFrame.js";
import { DiscardDialog, PublishDialog } from "./PublishDialog.js";
import { SidePanel } from "./SidePanel.js";
import { SpacingHandles } from "./SpacingHandles.js";
import { PresenceAvatars, RemoteLayer } from "./Presence.js";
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
/**
 * Altura mínima do editor (px): vale só quando a área visível da página é menor que isso (aí a página rola). Abaixo
 * de `lg`, cabeçalho do celular e título da integração deixam menos de 560 px úteis num aparelho comum.
 */
export const LANDING_EDITOR_MIN_HEIGHT = { base: 400, lg: 560 };
const LG_QUERY = "(min-width: 1024px)";
/**
 * Caixa do editor (e do carregando): ocupa exatamente a área visível do contêiner rolável (o `<main>` do app) a partir
 * do próprio topo, medida (`useFillViewportHeight`), e não estimada pela altura da janela. O que fica acima (título,
 * avisos, cabeçalho do celular, padding) varia de app para app; a medida desconta tudo, sem sobrar rolagem.
 */
function EditorBox({ children }) {
    const ref = useRef(null);
    const wide = useMediaQuery(LG_QUERY);
    const minHeight = wide ? LANDING_EDITOR_MIN_HEIGHT.lg : LANDING_EDITOR_MIN_HEIGHT.base;
    const height = useFillViewportHeight(ref, true, minHeight);
    return (_jsx("div", { ref: ref, className: "min-w-0", style: { height: height ?? minHeight }, "data-testid": "landing-editor-box", children: children }));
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
            if (editorRef.current.canEdit)
                editorRef.current.collab.sendCursor(event.pageX, event.pageY, editorRef.current.device);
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
    const [library, setLibrary] = useState(null);
    const ai = useLandingAi(editor.canEdit && editor.abilities.ia, editor.collab.clientId);
    const [aiTarget, setAiTarget] = useState(null);
    const [aiChosen, setAiChosen] = useState(new Set());
    const pageProposal = ai.pageProposal;
    // Ao chegar uma proposta da página pronta, marca o que entra no "Aceitar tudo" (os que exigem aceite ficam de fora).
    const readyKey = pageProposal?.status === "pronta" ? pageProposal.id : null;
    useEffect(() => {
        if (!readyKey || !pageProposal)
            return;
        setAiChosen(new Set(pageProposal.itens.filter((item) => item.status === "pronto" && !item.exigeAceite).map((item) => item.blocoId)));
        // Só quando muda a proposta pronta.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [readyKey]);
    /** A prévia mostra a proposta pronta (bloco ou página, só os itens marcados); nada é gravado até aplicar. */
    const shownDoc = ai.blockProposal?.status === "pronta" ? previewProposal(editor.doc, ai.blockProposal) : pageProposal?.status === "pronta" ? previewProposal(editor.doc, pageProposal, aiChosen) : editor.doc;
    const [dragging, setDragging] = useState(null);
    const dragTarget = useRef(null);
    const dragStart = useRef(null);
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));
    const frameScrollY = () => frameDoc?.defaultView?.scrollY ?? 0;
    const reducedMotion = () => Boolean(frameDoc?.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    /** Fantasma e encaixe para um deslocamento do ponteiro (px da prévia) desde o começo do arraste. */
    const dragView = (delta) => {
        const start = dragStart.current;
        if (!start)
            return null;
        const scrolled = frameScrollY() - start.scrollY;
        const pointerY = start.pointer.y + delta.y + scrolled;
        const candidates = dropCandidates(editor.model, editor.doc, rects, start.block.tipo);
        const target = nearestDrop(candidates, pointerY);
        const follow = start.origin.top + delta.y + scrolled;
        const { top, snapped } = ghostTop(follow, target, scale, !reducedMotion());
        return { block: start.block, candidates, target, ghost: { left: start.origin.left + delta.x, top, width: start.origin.width, html: start.html, snapped } };
    };
    const onDragStart = (event) => {
        const id = String(event.active.id);
        const found = findBlock(editor.doc, id);
        const origin = rects.blocks.get(id);
        if (!found || !origin)
            return;
        const activator = event.activatorEvent;
        const scrollY = frameScrollY();
        // O ponteiro em coordenadas da página; pelo teclado, o centro do bloco.
        const pointer = typeof activator?.clientY === "number" ? { x: (activator.clientX ?? 0) + (frameDoc?.defaultView?.scrollX ?? 0), y: activator.clientY + scrollY } : { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 };
        dragStart.current = { block: found.block, origin, pointer, scrollY, html: renderedBlockHtml(id) };
        const view = dragView({ x: 0, y: 0 });
        dragTarget.current = view?.target ?? null;
        setDragging(view);
    };
    const onDragMove = (event) => {
        const view = dragView(event.delta);
        dragTarget.current = view?.target ?? null;
        setDragging(view);
    };
    const endDrag = (drop) => {
        const target = drop ? dragTarget.current : null;
        dragTarget.current = null;
        const start = dragStart.current;
        dragStart.current = null;
        setDragging(null);
        if (!target || !start)
            return;
        const from = findBlock(editor.doc, start.block.id);
        if (!from)
            return;
        const index = moveIndex({ sectionId: from.section.id, index: from.blockIndex }, target);
        if (index === null)
            return;
        editor.apply([{ op: "move-block", bloco: from.block.id, secao: target.sectionId, indice: index }], { label: "Mover elemento", confirm: true });
    };
    // O bloco de origem fica esmaecido enquanto o fantasma anda.
    const draggingId = dragging?.block.id ?? null;
    useEffect(() => {
        if (!draggingId || !frameDoc)
            return;
        const element = frameDoc.querySelector(`[data-landing-block="${CSS.escape(draggingId)}"]`);
        if (!element)
            return;
        const previous = element.style.opacity;
        element.style.opacity = "0.35";
        element.dataset.landingDragging = "";
        return () => {
            element.style.opacity = previous;
            delete element.dataset.landingDragging;
        };
    }, [draggingId, frameDoc]);
    const openMenu = useCallback((target, point) => setMenu({ ...target, point }), []);
    const others = editor.collab.members.filter((member) => member.id !== editor.collab.me).map((member) => member.nome);
    return (_jsx(LandingAiContext.Provider, { value: ai, children: _jsxs("div", { className: cn("flex flex-col overflow-hidden bg-card", fullscreen ? "fixed inset-0 z-50" : "relative h-full rounded-lg border"), "data-testid": "landing-editor", children: [_jsx(Toolbar, { scale: scale, fullscreen: fullscreen, onFullscreen: () => setFullscreen((value) => !value), onPublish: () => setPublishing(true), onDiscard: () => setDiscarding(true), presence: _jsx(PresenceAvatars, {}) }), _jsxs("div", { className: "flex min-h-0 flex-1 flex-col lg:flex-row", children: [_jsxs("div", { className: "relative min-h-0 min-w-0 flex-1", children: [_jsxs(PreviewFrame, { device: editor.device, zoom: editor.zoom, css: editor.css, bodyClassName: editor.options.previewClassName, onDocument: setFrameDoc, onScale: setScale, editableMode: editor.canEdit, motion: editor.animations, label: editor.canEdit ? "Prévia editável do rascunho" : "Prévia da versão vigente", children: [_jsx(LandingEditorBridgeContext.Provider, { value: editor.bridge, children: _jsx(LandingDocumentView, { model: editor.model, view: editor.options.view, document: shownDoc, context: editor.previewContext }, editor.animationsRun) }), _jsxs(DndContext, { sensors: sensors, measuring: { droppable: { strategy: MeasuringStrategy.Always } }, onDragStart: onDragStart, onDragMove: onDragMove, onDragEnd: () => endDrag(true), onDragCancel: () => endDrag(false), children: [_jsx(EditorOverlay, { rects: rects, hover: hover, scale: scale, onOpenMenu: openMenu }), !dragging && _jsx(SpacingHandles, { rects: rects, scale: scale }), !dragging && _jsx(ResizeHandles, { rects: rects, scale: scale }), _jsx(StructureLayer, { rects: rects, scale: scale, dragging: dragging, onAdd: setLibrary })] }), _jsx(RemoteLayer, { rects: rects, scale: scale })] }), _jsx(ProposalBar, { onRetry: (blockId, pedido, point) => setAiTarget({ blockId, point, pedido }) }), !frameDoc && (_jsx("div", { className: "absolute inset-0 bg-background", children: _jsx(LandingPreviewSkeleton, {}) }))] }), _jsx("div", { className: "h-[45%] min-h-0 shrink-0 border-t lg:h-auto lg:w-80 lg:border-t-0 xl:w-96", children: _jsx(SidePanel, { aiChosen: aiChosen, onAiChosen: setAiChosen }) })] }), _jsx(ElementMenu, { target: menu, onClose: () => setMenu(null), onAskAi: (blockId, point) => setAiTarget({ blockId, point }) }), _jsx(BlockAiPopover, { target: aiTarget, onClose: () => setAiTarget(null) }), _jsx(BlockLibrary, { target: library, onClose: () => setLibrary(null) }), editor.canEdit && _jsx(PublishDialog, { open: publishing, onOpenChange: setPublishing, others: others }), editor.canEdit && _jsx(DiscardDialog, { open: discarding, onOpenChange: setDiscarding, others: others })] }) }));
}
/** Tela do editor (estado do servidor → provider → layout), com carregando, erro e "Tentar novamente". */
export function LandingEditorScreen({ options }) {
    const query = useLandingEditorState();
    if (!query.isLoading && (query.isError || !query.data))
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a p\u00E1gina de apresenta\u00E7\u00E3o", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() });
    // A mesma caixa no carregando e no editor montado: a altura medida segue igual e nada pula.
    return (_jsx(EditorBox, { children: query.isLoading || !query.data ? (_jsx("div", { className: "h-full overflow-hidden rounded-lg border", children: _jsx(LandingPreviewSkeleton, {}) })) : (_jsx(LandingEditorProvider, { options: options, state: query.data, children: _jsx(EditorLayout, {}) })) }));
}
