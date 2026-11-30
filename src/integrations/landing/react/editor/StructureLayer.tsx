"use client"

import { useDroppable } from "@dnd-kit/core"
import { Plus } from "lucide-react"
import type { LandingBlock, LandingSection } from "../../document/definition"
import { blockAllowedIn, findBlock, findSection } from "../../document/rules"
import { useLandingEditor } from "./controller"
import type { FrameRects, PageRect } from "./frame-geometry"
import type { LibraryTarget } from "./BlockLibrary"

/**
 * Os botões ficam nas pontas (elementos à direita, seções à esquerda) para não cobrir os puxadores de espaçamento, que
 * ficam no centro das bordas.
 *
 * Estrutura na prévia (dentro do iframe): botões "Adicionar" entre os blocos da seção em foco e entre as seções, e,
 * durante o arraste de um bloco, as faixas onde ele pode cair (só nas seções que o aceitam), com o indicador.
 */

export interface DropTarget {
    sectionId: string
    index: number
}

export const dropId = (target: DropTarget) => `${target.sectionId}::${target.index}`
export const parseDropId = (id: string): DropTarget | null => {
    const [sectionId, index] = id.split("::")
    return sectionId && index !== undefined ? { sectionId, index: Number(index) } : null
}

/** Posições de inserção numa seção: antes de cada bloco e depois do último (y no meio do espaço). */
function insertionPoints(section: LandingSection, rect: PageRect, rects: FrameRects): { index: number; y: number }[] {
    const blocks = section.blocos.map((block) => rects.blocks.get(block.id)).filter((item): item is PageRect => Boolean(item))
    if (!blocks.length) return [{ index: 0, y: rect.top + rect.height / 2 }]
    const points = [{ index: 0, y: blocks[0].top - 4 }]
    for (let i = 1; i < blocks.length; i++) points.push({ index: i, y: (blocks[i - 1].top + blocks[i - 1].height + blocks[i].top) / 2 })
    points.push({ index: blocks.length, y: blocks[blocks.length - 1].top + blocks[blocks.length - 1].height + 4 })
    return points
}

function DropZone({ target, rect, y, scale }: { target: DropTarget; rect: PageRect; y: number; scale: number }) {
    const { setNodeRef, isOver } = useDroppable({ id: dropId(target), data: target })
    const height = 20 / scale
    return (
        <div ref={setNodeRef} data-landing-ui data-testid="landing-drop-zone" style={{ position: "absolute", left: rect.left, top: y - height / 2, width: rect.width, height, pointerEvents: "none" }}>
            <div className={isOver ? "bg-primary" : "bg-primary/25"} style={{ position: "absolute", left: 0, right: 0, top: height / 2 - (isOver ? 2 : 1) / scale, height: (isOver ? 4 : 2) / scale, borderRadius: 2 / scale }} />
        </div>
    )
}

function AddButton({ label, x, y, scale, onClick }: { label: string; x: number; y: number; scale: number; onClick(): void }) {
    const size = 22 / scale
    return (
        <button
            type="button"
            data-landing-ui
            aria-label={label}
            title={label}
            onClick={onClick}
            className="absolute inline-flex items-center justify-center rounded-full border border-primary bg-background text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
            style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, pointerEvents: "auto" }}
        >
            <Plus aria-hidden style={{ width: 14 / scale, height: 14 / scale }} />
        </button>
    )
}

export function StructureLayer({ rects, scale, dragging, onAdd }: { rects: FrameRects; scale: number; dragging: LandingBlock | null; onAdd(target: LibraryTarget): void }) {
    const editor = useLandingEditor()
    if (!editor.canEdit || editor.editing) return null
    const doc = editor.doc
    const focusSectionId = editor.selection?.kind === "section" ? editor.selection.id : editor.selection?.kind === "block" ? (findBlock(doc, editor.selection.id)?.section.id ?? null) : null
    const focus = focusSectionId ? findSection(doc, focusSectionId) : null

    if (dragging) {
        return (
            <div data-landing-ui style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483002 }}>
                {doc.secoes
                    .filter((section) => section.visivel && blockAllowedIn(editor.model, section.tipo, dragging.tipo))
                    .flatMap((section) => {
                        const rect = rects.sections.get(section.id)
                        if (!rect) return []
                        return insertionPoints(section, rect, rects).map((point) => <DropZone key={`${section.id}-${point.index}`} target={{ sectionId: section.id, index: point.index }} rect={rect} y={point.y} scale={scale} />)
                    })}
            </div>
        )
    }

    const buttons: { key: string; label: string; x: number; y: number; target: LibraryTarget }[] = []
    if (focus && focus.section.visivel) {
        const rect = rects.sections.get(focus.section.id)
        if (rect) {
            const hasLibrary = Object.values(editor.model.blocos).some((type) => type.novo && blockAllowedIn(editor.model, focus.section.tipo, type.tipo))
            if (hasLibrary)
                for (const point of insertionPoints(focus.section, rect, rects)) buttons.push({ key: `b-${point.index}`, label: "Adicionar elemento aqui", x: rect.left + rect.width - 28 / scale, y: point.y, target: { kind: "block", sectionId: focus.section.id, index: point.index } })
            const first = doc.secoes[0]
            const last = doc.secoes[doc.secoes.length - 1]
            const fixedFirst = editor.model.secoes[first.tipo]?.posicao === "primeira"
            const fixedLast = editor.model.secoes[last.tipo]?.posicao === "ultima"
            if (!(focus.index === 0 && fixedFirst)) buttons.push({ key: "s-top", label: "Adicionar seção acima", x: rect.left + 24 / scale, y: rect.top, target: { kind: "section", index: focus.index } })
            if (!(focus.index === doc.secoes.length - 1 && fixedLast)) buttons.push({ key: "s-bottom", label: "Adicionar seção abaixo", x: rect.left + 24 / scale, y: rect.top + rect.height, target: { kind: "section", index: focus.index + 1 } })
        }
    }
    return (
        <div data-landing-ui style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483002 }}>
            {buttons.map((button) => (
                <AddButton key={button.key} label={button.label} x={button.x} y={button.y} scale={scale} onClick={() => onAdd(button.target)} />
            ))}
        </div>
    )
}
