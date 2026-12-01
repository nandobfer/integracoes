"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { DndContext, KeyboardSensor, MeasuringStrategy, PointerSensor, useSensor, useSensors, type DragMoveEvent, type DragStartEvent } from "@dnd-kit/core"
import type { LandingBlock } from "../../document/definition"
import { findBlock } from "../../document/rules"
import { BlockLibrary, type LibraryTarget } from "./BlockLibrary"
import { dropCandidates, ghostTop, moveIndex, nearestDrop } from "./drag"
import type { PageRect } from "./frame-geometry"
import { ResizeHandles } from "./ResizeHandles"
import { renderedBlockHtml } from "./SlotCodeDialog"
import { StructureLayer, type LandingDragView } from "./StructureLayer"
import { BlockAiPopover, LandingAiContext, type BlockAiTarget } from "./ai/BlockAiPopover"
import { ProposalBar } from "./ai/ProposalBar"
import { previewProposal, useLandingAi } from "./ai/useLandingAi"
import { ErrorState } from "../../../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../../../react/runtime"
import { Skeleton } from "../../../../react/ui/skeleton"
import { cn } from "../../../../react/lib/utils"
import { useMediaQuery } from "../../../../react/hooks/useMediaQuery"
import { useFillViewportHeight } from "../../../../react/hooks/useScrollViewportHeight"
import { LandingDocumentView, LandingEditorBridgeContext } from "../../render"
import { useLandingEditorState } from "./api"
import { LandingEditorProvider, useLandingEditor, type LandingEditorClientOptions } from "./controller"
import { ElementMenu, type ElementMenuTarget } from "./ElementMenu"
import { useFrameRects } from "./frame-geometry"
import { EditorOverlay, type LandingHover } from "./Overlay"
import { PreviewFrame } from "./PreviewFrame"
import { DiscardDialog, PublishDialog } from "./PublishDialog"
import { SidePanel } from "./SidePanel"
import { SpacingHandles } from "./SpacingHandles"
import { PresenceAvatars, RemoteLayer } from "./Presence"
import { Toolbar } from "./Toolbar"

/**
 * Editor da Landing Page: a área principal é a PRÓPRIA página renderizada (o rascunho, ou a vigente para quem só vê),
 * com zoom, Desktop/Celular, destaque dos editáveis, edição no próprio lugar, menu de ações e desfazer/refazer. O
 * painel auxiliar fica ao lado. Links e botões da prévia não navegam.
 */

const NO_HOVER: LandingHover = { blockId: null, field: null, sectionId: null }

/** Elemento do evento. Sem `instanceof`: os nós da prévia são de OUTRA janela (o iframe), com outras classes `Element`. */
export const eventElement = (target: EventTarget | null): Element | null => {
    const node = target as Node | null
    if (!node || typeof node.nodeType !== "number") return null
    return node.nodeType === 1 ? (node as Element) : node.parentElement
}

const closest = (target: EventTarget | null, selector: string): HTMLElement | null => (eventElement(target)?.closest(selector) as HTMLElement | null) ?? null

function hoverOf(target: EventTarget | null): LandingHover {
    if (closest(target, "[data-landing-ui]")) return NO_HOVER
    const block = closest(target, "[data-landing-block]")
    const field = closest(target, "[data-landing-field]")
    const section = closest(target, "[data-landing-section]")
    return { blockId: block?.dataset.landingBlock ?? null, field: field && block?.contains(field) ? (field.dataset.landingField ?? null) : null, sectionId: section?.dataset.landingSection ?? null }
}

const isTyping = (target: EventTarget | null) => {
    const element = eventElement(target) as HTMLElement | null
    return Boolean(element && (element.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)))
}

/** Esqueleto com a forma da página (topo, início e três cartões) enquanto a prévia carrega. */
export function LandingPreviewSkeleton() {
    return (
        <div className="flex h-full flex-col gap-6 p-6" aria-label="Carregando a prévia" role="status">
            <div className="flex items-center justify-between">
                <Skeleton className="h-8 w-32" />
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-24" />
                </div>
            </div>
            <Skeleton className="h-64 w-full" />
            <div className="grid grid-cols-3 gap-4">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
            </div>
        </div>
    )
}

/**
 * Altura mínima do editor (px): vale só quando a área visível da página é menor que isso (aí a página rola). Abaixo
 * de `lg`, cabeçalho do celular e título da integração deixam menos de 560 px úteis num aparelho comum.
 */
export const LANDING_EDITOR_MIN_HEIGHT = { base: 400, lg: 560 } as const
const LG_QUERY = "(min-width: 1024px)"

/**
 * Caixa do editor (e do carregando): ocupa exatamente a área visível do contêiner rolável (o `<main>` do app) a partir
 * do próprio topo, medida (`useFillViewportHeight`), e não estimada pela altura da janela. O que fica acima (título,
 * avisos, cabeçalho do celular, padding) varia de app para app; a medida desconta tudo, sem sobrar rolagem.
 */
function EditorBox({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null)
    const wide = useMediaQuery(LG_QUERY)
    const minHeight = wide ? LANDING_EDITOR_MIN_HEIGHT.lg : LANDING_EDITOR_MIN_HEIGHT.base
    const height = useFillViewportHeight(ref, true, minHeight)
    return (
        <div ref={ref} className="min-w-0" style={{ height: height ?? minHeight }} data-testid="landing-editor-box">
            {children}
        </div>
    )
}

function EditorLayout() {
    const editor = useLandingEditor()
    const [frameDoc, setFrameDoc] = useState<Document | null>(null)
    const [scale, setScale] = useState(1)
    const [hover, setHover] = useState<LandingHover>(NO_HOVER)
    const [menu, setMenu] = useState<ElementMenuTarget | null>(null)
    const [fullscreen, setFullscreen] = useState(false)
    const [publishing, setPublishing] = useState(false)
    const [discarding, setDiscarding] = useState(false)
    const rects = useFrameRects(frameDoc, editor.doc)
    const editorRef = useRef(editor)
    editorRef.current = editor
    const scaleRef = useRef(scale)
    scaleRef.current = scale
    const shortcutRef = useRef<(event: KeyboardEvent) => void>(() => undefined)
    shortcutRef.current = handleShortcut

    // Cliques, botão direito e passagem do mouse dentro da prévia: nada navega; o editor decide o que fazer.
    useEffect(() => {
        if (!frameDoc) return
        const frameWindow = frameDoc.defaultView
        let pending: LandingHover | null = null
        let frame = 0
        const onPointerMove = (event: PointerEvent) => {
            pending = hoverOf(event.target)
            if (editorRef.current.canEdit) editorRef.current.collab.sendCursor(event.pageX, event.pageY, editorRef.current.device)
            if (frame || !frameWindow) return
            frame = frameWindow.requestAnimationFrame(() => {
                frame = 0
                const next = pending ?? NO_HOVER
                setHover((previous) => (previous.blockId === next.blockId && previous.field === next.field && previous.sectionId === next.sectionId ? previous : next))
            })
        }
        const onLeave = () => setHover(NO_HOVER)
        const onClick = (event: MouseEvent) => {
            if (closest(event.target, "[data-landing-ui]") || closest(event.target, "[data-landing-editing]")) return
            event.preventDefault()
            event.stopPropagation()
            const current = editorRef.current
            setMenu(null)
            if (!current.canEdit) return
            const target = hoverOf(event.target)
            if (target.blockId) {
                const found = current.doc.secoes.flatMap((section) => section.blocos).find((block) => block.id === target.blockId)
                if (target.field && found && !current.model.blocos[found.tipo]?.somenteLeitura) current.startEditing(target.blockId, target.field)
                else current.select({ kind: "block", id: target.blockId })
                current.setPanelTab(current.panelTab === "pagina" || current.panelTab === "historico" ? "elemento" : current.panelTab)
            } else if (target.sectionId) {
                current.select({ kind: "section", id: target.sectionId })
                current.setPanelTab("elemento")
            } else current.select(null)
        }
        const onContextMenu = (event: MouseEvent) => {
            if (closest(event.target, "[data-landing-editing]")) return
            event.preventDefault()
            const current = editorRef.current
            if (!current.canEdit) return
            const target = hoverOf(event.target)
            if (!target.blockId && !target.sectionId) return
            current.select(target.blockId ? { kind: "block", id: target.blockId } : { kind: "section", id: target.sectionId! })
            const outer = frameDoc.defaultView?.frameElement?.getBoundingClientRect()
            setMenu({ ...(target.blockId ? { blockId: target.blockId } : { sectionId: target.sectionId! }), point: { x: (outer?.left ?? 0) + event.clientX * scaleRef.current, y: (outer?.top ?? 0) + event.clientY * scaleRef.current } })
        }
        const block = (event: Event) => {
            if (closest(event.target, "[data-landing-ui]")) return
            event.preventDefault()
            event.stopPropagation()
        }
        const onKeyDown = (event: KeyboardEvent) => shortcutRef.current(event)
        frameDoc.addEventListener("pointermove", onPointerMove)
        frameDoc.documentElement.addEventListener("pointerleave", onLeave)
        frameDoc.addEventListener("click", onClick, true)
        frameDoc.addEventListener("auxclick", block, true)
        frameDoc.addEventListener("submit", block, true)
        frameDoc.addEventListener("contextmenu", onContextMenu, true)
        frameDoc.addEventListener("keydown", onKeyDown)
        return () => {
            if (frame && frameWindow) frameWindow.cancelAnimationFrame(frame)
            frameDoc.removeEventListener("pointermove", onPointerMove)
            frameDoc.documentElement.removeEventListener("pointerleave", onLeave)
            frameDoc.removeEventListener("click", onClick, true)
            frameDoc.removeEventListener("auxclick", block, true)
            frameDoc.removeEventListener("submit", block, true)
            frameDoc.removeEventListener("contextmenu", onContextMenu, true)
            frameDoc.removeEventListener("keydown", onKeyDown)
        }
    }, [frameDoc])

    // Ctrl+Z / Ctrl+Shift+Z (fora de campos de texto, onde vale o desfazer do próprio campo) e Esc (sai da seleção).
    function handleShortcut(event: KeyboardEvent) {
        const current = editorRef.current
        if (!current.canEdit || isTyping(event.target)) return
        const mod = event.ctrlKey || event.metaKey
        if (mod && event.key.toLowerCase() === "z") {
            event.preventDefault()
            if (event.shiftKey) current.redo()
            else current.undo()
        } else if (mod && event.key.toLowerCase() === "y") {
            event.preventDefault()
            current.redo()
        } else if (event.key === "Escape" && current.selection) current.select(null)
    }
    useEffect(() => {
        const listener = (event: KeyboardEvent) => shortcutRef.current(event)
        window.addEventListener("keydown", listener)
        return () => window.removeEventListener("keydown", listener)
    }, [])

    const [library, setLibrary] = useState<LibraryTarget>(null)
    const ai = useLandingAi(editor.canEdit && editor.abilities.ia, editor.collab.clientId)
    const [aiTarget, setAiTarget] = useState<BlockAiTarget | null>(null)
    const [aiChosen, setAiChosen] = useState<Set<string>>(new Set())
    const pageProposal = ai.pageProposal
    // Ao chegar uma proposta da página pronta, marca o que entra no "Aceitar tudo" (os que exigem aceite ficam de fora).
    const readyKey = pageProposal?.status === "pronta" ? pageProposal.id : null
    useEffect(() => {
        if (!readyKey || !pageProposal) return
        setAiChosen(new Set(pageProposal.itens.filter((item) => item.status === "pronto" && !item.exigeAceite).map((item) => item.blocoId)))
        // Só quando muda a proposta pronta.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [readyKey])
    /** A prévia mostra a proposta pronta (bloco ou página, só os itens marcados); nada é gravado até aplicar. */
    const shownDoc = ai.blockProposal?.status === "pronta" ? previewProposal(editor.doc, ai.blockProposal) : pageProposal?.status === "pronta" ? previewProposal(editor.doc, pageProposal, aiChosen) : editor.doc
    const [dragging, setDragging] = useState<LandingDragView | null>(null)
    const dragTarget = useRef<LandingDragView["target"]>(null)
    const dragStart = useRef<{ block: LandingBlock; origin: PageRect; pointer: { x: number; y: number }; scrollY: number; html: string } | null>(null)
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor))
    const frameScrollY = () => frameDoc?.defaultView?.scrollY ?? 0
    const reducedMotion = () => Boolean(frameDoc?.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    /** Fantasma e encaixe para um deslocamento do ponteiro (px da prévia) desde o começo do arraste. */
    const dragView = (delta: { x: number; y: number }): LandingDragView | null => {
        const start = dragStart.current
        if (!start) return null
        const scrolled = frameScrollY() - start.scrollY
        const pointerY = start.pointer.y + delta.y + scrolled
        const candidates = dropCandidates(editor.model, editor.doc, rects, start.block.tipo)
        const target = nearestDrop(candidates, pointerY)
        const follow = start.origin.top + delta.y + scrolled
        const { top, snapped } = ghostTop(follow, target, scale, !reducedMotion())
        return { block: start.block, candidates, target, ghost: { left: start.origin.left + delta.x, top, width: start.origin.width, html: start.html, snapped } }
    }
    const onDragStart = (event: DragStartEvent) => {
        const id = String(event.active.id)
        const found = findBlock(editor.doc, id)
        const origin = rects.blocks.get(id)
        if (!found || !origin) return
        const activator = event.activatorEvent as Partial<PointerEvent> | null
        const scrollY = frameScrollY()
        // O ponteiro em coordenadas da página; pelo teclado, o centro do bloco.
        const pointer = typeof activator?.clientY === "number" ? { x: (activator.clientX ?? 0) + (frameDoc?.defaultView?.scrollX ?? 0), y: activator.clientY + scrollY } : { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 }
        dragStart.current = { block: found.block, origin, pointer, scrollY, html: renderedBlockHtml(id) }
        const view = dragView({ x: 0, y: 0 })
        dragTarget.current = view?.target ?? null
        setDragging(view)
    }
    const onDragMove = (event: DragMoveEvent) => {
        const view = dragView(event.delta)
        dragTarget.current = view?.target ?? null
        setDragging(view)
    }
    const endDrag = (drop: boolean) => {
        const target = drop ? dragTarget.current : null
        dragTarget.current = null
        const start = dragStart.current
        dragStart.current = null
        setDragging(null)
        if (!target || !start) return
        const from = findBlock(editor.doc, start.block.id)
        if (!from) return
        const index = moveIndex({ sectionId: from.section.id, index: from.blockIndex }, target)
        if (index === null) return
        editor.apply([{ op: "move-block", bloco: from.block.id, secao: target.sectionId, indice: index }], { label: "Mover elemento", confirm: true })
    }
    // O bloco de origem fica esmaecido enquanto o fantasma anda.
    const draggingId = dragging?.block.id ?? null
    useEffect(() => {
        if (!draggingId || !frameDoc) return
        const element = frameDoc.querySelector<HTMLElement>(`[data-landing-block="${CSS.escape(draggingId)}"]`)
        if (!element) return
        const previous = element.style.opacity
        element.style.opacity = "0.35"
        element.dataset.landingDragging = ""
        return () => {
            element.style.opacity = previous
            delete element.dataset.landingDragging
        }
    }, [draggingId, frameDoc])
    const openMenu = useCallback((target: { blockId?: string; sectionId?: string }, point: { x: number; y: number }) => setMenu({ ...target, point }), [])
    const others = editor.collab.members.filter((member) => member.id !== editor.collab.me).map((member) => member.nome)

    return (
        <LandingAiContext.Provider value={ai}>
        {/*
          * `relative`: o editor é o bloco de contenção dos absolutos de dentro. Sem ele, um absoluto do painel (o `<select>`
          * escondido do Radix, lá embaixo do conteúdo) escapava do `overflow-hidden` e esticava a rolagem do `<main>`.
          */}
        <div className={cn("flex flex-col overflow-hidden bg-card", fullscreen ? "fixed inset-0 z-50" : "relative h-full rounded-lg border")} data-testid="landing-editor">
            <Toolbar scale={scale} fullscreen={fullscreen} onFullscreen={() => setFullscreen((value) => !value)} onPublish={() => setPublishing(true)} onDiscard={() => setDiscarding(true)} presence={<PresenceAvatars />} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div className="relative min-h-0 min-w-0 flex-1">
                    <PreviewFrame
                        device={editor.device}
                        zoom={editor.zoom}
                        css={editor.css}
                        bodyClassName={editor.options.previewClassName}
                        onDocument={setFrameDoc}
                        onScale={setScale}
                        editableMode={editor.canEdit}
                        motion={editor.animations}
                        label={editor.canEdit ? "Prévia editável do rascunho" : "Prévia da versão vigente"}
                    >
                        <LandingEditorBridgeContext.Provider value={editor.bridge}>
                            <LandingDocumentView key={editor.animationsRun} model={editor.model} view={editor.options.view} document={shownDoc} context={editor.previewContext} />
                        </LandingEditorBridgeContext.Provider>
                        <DndContext sensors={sensors} measuring={{ droppable: { strategy: MeasuringStrategy.Always } }} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={() => endDrag(true)} onDragCancel={() => endDrag(false)}>
                            <EditorOverlay rects={rects} hover={hover} scale={scale} onOpenMenu={openMenu} />
                            {!dragging && <SpacingHandles rects={rects} scale={scale} />}
                            {!dragging && <ResizeHandles rects={rects} scale={scale} />}
                            <StructureLayer rects={rects} scale={scale} dragging={dragging} onAdd={setLibrary} />
                        </DndContext>
                        <RemoteLayer rects={rects} scale={scale} />
                    </PreviewFrame>
                    <ProposalBar onRetry={(blockId, pedido, point) => setAiTarget({ blockId, point, pedido })} />
                    {!frameDoc && (
                        <div className="absolute inset-0 bg-background">
                            <LandingPreviewSkeleton />
                        </div>
                    )}
                </div>
                <div className="h-[45%] min-h-0 shrink-0 border-t lg:h-auto lg:w-80 lg:border-t-0 xl:w-96">
                    <SidePanel aiChosen={aiChosen} onAiChosen={setAiChosen} />
                </div>
            </div>
            <ElementMenu target={menu} onClose={() => setMenu(null)} onAskAi={(blockId, point) => setAiTarget({ blockId, point })} />
            <BlockAiPopover target={aiTarget} onClose={() => setAiTarget(null)} />
            <BlockLibrary target={library} onClose={() => setLibrary(null)} />
            {editor.canEdit && <PublishDialog open={publishing} onOpenChange={setPublishing} others={others} />}
            {editor.canEdit && <DiscardDialog open={discarding} onOpenChange={setDiscarding} others={others} />}
        </div>
        </LandingAiContext.Provider>
    )
}

/** Tela do editor (estado do servidor → provider → layout), com carregando, erro e "Tentar novamente". */
export function LandingEditorScreen({ options }: { options: LandingEditorClientOptions<unknown> }) {
    const query = useLandingEditorState()
    if (!query.isLoading && (query.isError || !query.data))
        return <ErrorState title="Não foi possível carregar a página de apresentação" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
    // A mesma caixa no carregando e no editor montado: a altura medida segue igual e nada pula.
    return (
        <EditorBox>
            {query.isLoading || !query.data ? (
                <div className="h-full overflow-hidden rounded-lg border">
                    <LandingPreviewSkeleton />
                </div>
            ) : (
                <LandingEditorProvider options={options} state={query.data}>
                    <EditorLayout />
                </LandingEditorProvider>
            )}
        </EditorBox>
    )
}
