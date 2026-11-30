"use client"

import type { CSSProperties, ReactNode } from "react"
import { useDraggable } from "@dnd-kit/core"
import { GripVertical, MoreHorizontal } from "lucide-react"
import { findSection, sectionLabel } from "../../document/rules"
import { useLandingEditor } from "./controller"
import { targetLabel } from "./fields"
import type { FrameRects, PageRect } from "./frame-geometry"

/**
 * Camadas do editor DENTRO da prévia (coordenadas da página, então acompanham zoom e rolagem): dica tracejada nos
 * editáveis ("Mostrar editáveis"), contorno com rótulo ao passar o mouse e o contorno da seleção com o botão de ações.
 * Tudo marcado com `data-landing-ui` (cliques aqui não são tratados como cliques na página).
 */

export interface LandingHover {
    blockId: string | null
    field: string | null
    sectionId: string | null
}

const box = (rect: PageRect, pad = 0): CSSProperties => ({ position: "absolute", left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 })

function Label({ rect, scale, children, tone = "primary", action }: { rect: PageRect; scale: number; children: ReactNode; tone?: "primary" | "muted"; action?: ReactNode }) {
    const fontSize = 12 / scale
    return (
        <div
            data-landing-ui
            className={`absolute flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 font-sans font-medium shadow-sm ${tone === "primary" ? "bg-primary text-primary-foreground" : "bg-foreground text-background"}`}
            style={{ left: rect.left, top: Math.max(0, rect.top - fontSize * 1.9), fontSize, lineHeight: 1.6, pointerEvents: action ? "auto" : "none" }}
        >
            {children}
            {action}
        </div>
    )
}

/** Alça de arrastar o bloco selecionado (o arraste solta nas faixas da `StructureLayer`). */
function DragHandle({ blockId, scale }: { blockId: string; scale: number }) {
    const { attributes, listeners, setNodeRef } = useDraggable({ id: blockId })
    return (
        <button ref={setNodeRef} type="button" data-landing-ui aria-label="Arrastar para mover" title="Arrastar para mover" className="inline-flex cursor-grab items-center justify-center rounded-sm hover:bg-primary-foreground/20 active:cursor-grabbing" style={{ width: 18 / scale, height: 18 / scale, touchAction: "none" }} {...attributes} {...listeners}>
            <GripVertical aria-hidden style={{ width: 14 / scale, height: 14 / scale }} />
        </button>
    )
}

export function EditorOverlay({ rects, hover, scale, onOpenMenu }: { rects: FrameRects; hover: LandingHover; scale: number; onOpenMenu(target: { blockId?: string; sectionId?: string }, point: { x: number; y: number }): void }) {
    const editor = useLandingEditor()
    if (!editor.canEdit) return null
    const border = 1.5 / scale
    const selectedBlock = editor.selection?.kind === "block" ? editor.selection.id : null
    const selectedSection = editor.selection?.kind === "section" ? editor.selection.id : null
    const hoverRect = hover.blockId ? rects.blocks.get(hover.blockId) : hover.sectionId ? rects.sections.get(hover.sectionId) : undefined
    const selectionRect = selectedBlock ? rects.blocks.get(selectedBlock) : selectedSection ? rects.sections.get(selectedSection) : undefined
    const menuButton = (target: { blockId?: string; sectionId?: string }) => (
        <button
            type="button"
            aria-label="Ações do elemento"
            className="inline-flex items-center justify-center rounded-sm hover:bg-primary-foreground/20"
            style={{ width: 18 / scale, height: 18 / scale }}
            onClick={(event) => {
                const frame = event.currentTarget.ownerDocument.defaultView?.frameElement
                const outer = frame?.getBoundingClientRect()
                const inner = event.currentTarget.getBoundingClientRect()
                onOpenMenu(target, { x: (outer?.left ?? 0) + inner.right * scale, y: (outer?.top ?? 0) + inner.bottom * scale })
            }}
        >
            <MoreHorizontal aria-hidden style={{ width: 14 / scale, height: 14 / scale }} />
        </button>
    )
    const sectionName = (sectionId: string) => {
        const found = findSection(editor.doc, sectionId)
        return found ? `Seção ${sectionLabel(editor.model, found.section)}` : "Seção"
    }

    return (
        <div data-landing-ui aria-hidden={false} className="pointer-events-none" style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483000 }}>
            {editor.showEditables &&
                [...rects.blocks].map(([id, rect]) => (
                    <div key={id} data-landing-ui data-testid="landing-editable-hint" className="rounded-[2px] border-dashed border-primary/35" style={{ ...box(rect, 2), borderWidth: border }} />
                ))}
            {hoverRect && (hover.blockId ?? hover.sectionId) !== (selectedBlock ?? selectedSection) && (
                <>
                    <div data-landing-ui className="rounded-[2px] border-primary" style={{ ...box(hoverRect, 2), borderWidth: border * 1.5, borderStyle: "solid" }} />
                    <Label rect={hoverRect} scale={scale}>
                        {hover.blockId ? targetLabel(editor.model, editor.doc, hover.blockId, hover.field) : sectionName(hover.sectionId!)}
                    </Label>
                </>
            )}
            {selectionRect && (
                <>
                    <div data-landing-ui data-testid="landing-selection" className="rounded-[2px] border-primary" style={{ ...box(selectionRect, 3), borderWidth: border * 2, borderStyle: "solid" }} />
                    <Label
                        rect={selectionRect}
                        scale={scale}
                        action={
                            <>
                                {selectedBlock && !editor.lockedBy(selectedBlock) && <DragHandle blockId={selectedBlock} scale={scale} />}
                                {menuButton(selectedBlock ? { blockId: selectedBlock } : { sectionId: selectedSection! })}
                            </>
                        }
                    >
                        {selectedBlock ? targetLabel(editor.model, editor.doc, selectedBlock) : sectionName(selectedSection!)}
                    </Label>
                </>
            )}
        </div>
    )
}
