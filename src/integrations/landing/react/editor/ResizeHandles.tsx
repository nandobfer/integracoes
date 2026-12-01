"use client"

import { useCallback, useState, type PointerEvent as ReactPointerEvent } from "react"
import type { LandingFieldDef, LandingSizeOption } from "../../document/definition"
import type { LandingOp } from "../../document/ops"
import { findBlock } from "../../document/rules"
import type { LandingResponsive } from "../../document/tokens"
import { useLandingEditor } from "./controller"
import { sizeOptionsFor } from "./FieldEditors"
import type { FrameRects } from "./frame-geometry"
import { nearestSize } from "./snap"
import { withDeviceValue } from "./TokenControls"

/**
 * Alça de redimensionar o bloco selecionado na prévia (logo, imagem...): aparece nos blocos com um campo `tamanho`
 * `arrastavel`, mede o elemento marcado com `data-landing-resize` (ou o próprio bloco), anda nos passos do campo (os que
 * valem na seção) e grava no modo ativo (Celular = base, Desktop = `lg:`), como os puxadores de espaçamento.
 */

type SizeField = Extract<LandingFieldDef, { kind: "tamanho" }>

interface Drag {
    start: number
    startSize: number
    available: number
    /** Elemento centralizado cresce para os dois lados: o arraste conta em dobro. */
    factor: number
    options: readonly LandingSizeOption[]
    value: LandingResponsive<string>
    label: string
    last: LandingOp | null
}

const asResponsive = (value: unknown): LandingResponsive<string> => {
    const record = value && typeof value === "object" ? (value as Partial<LandingResponsive<unknown>>) : {}
    return { base: typeof record.base === "string" ? record.base : null, lg: typeof record.lg === "string" ? record.lg : null }
}

export function ResizeHandles({ rects, scale }: { rects: FrameRects; scale: number }) {
    const editor = useLandingEditor()
    const [doc, setDoc] = useState<Document | null>(null)
    const rootRef = useCallback((node: HTMLDivElement | null) => {
        if (node) setDoc(node.ownerDocument)
    }, [])
    const [drag, setDrag] = useState<Drag | null>(null)
    if (!editor.canEdit || editor.selection?.kind !== "block" || editor.editing) return <div ref={rootRef} data-landing-ui hidden />
    const blockId = editor.selection.id
    const found = findBlock(editor.doc, blockId)
    const field = found ? (editor.model.blocos[found.block.tipo]?.fields.find((item) => item.kind === "tamanho" && item.arrastavel) as SizeField | undefined) : undefined
    const wrapper = doc?.querySelector<HTMLElement>(`[data-landing-block="${CSS.escape(blockId)}"]`) ?? null
    const target = wrapper?.querySelector<HTMLElement>("[data-landing-resize]") ?? wrapper
    const view = doc?.defaultView
    if (!found || !field || !wrapper || !target || !view || editor.lockedBy(blockId) || !rects.blocks.has(blockId)) return <div ref={rootRef} data-landing-ui hidden />

    const box = target.getBoundingClientRect()
    const outer = wrapper.getBoundingClientRect()
    const rect = { left: box.left + view.scrollX, top: box.top + view.scrollY, width: box.width, height: box.height }
    const vertical = field.arrastavel === "vertical"
    const options = sizeOptionsFor(field, found.section.tipo)
    const value = asResponsive(found.block.conteudo[field.path])
    const describe = (option: LandingSizeOption | null) => `${field.label}: ${option ? option.label : "padrão"}`

    const start = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        const centered = Math.abs(box.left - outer.left - (outer.right - box.right)) < 2 && box.width < outer.width - 2
        setDrag({ start: vertical ? event.clientY : event.clientX, startSize: vertical ? box.height : box.width, available: outer.width, factor: !vertical && centered ? 2 : 1, options, value, label: describe(null), last: null })
    }
    const move = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!drag) return
        const delta = ((vertical ? event.clientY : event.clientX) - drag.start) * drag.factor
        const option = nearestSize(drag.options, drag.startSize + delta, drag.available)
        if (!option) return
        const label = describe(option)
        if (label === drag.label) return
        const last: LandingOp = { op: "set-field", bloco: blockId, campo: field.path, valor: withDeviceValue(drag.value, editor.device, option.token) }
        editor.apply([last], { label: field.label, key: `tamanho:${blockId}:${field.path}` })
        setDrag({ ...drag, label, last })
    }
    const end = () => {
        if (!drag) return
        if (drag.last) editor.apply([drag.last], { label: field.label, key: `tamanho:${blockId}:${field.path}`, confirm: true })
        setDrag(null)
    }

    const grip = 12 / scale
    const font = 12 / scale
    const style = vertical
        ? { left: rect.left + rect.width / 2 - 24 / scale, top: rect.top + rect.height - grip / 2, width: 48 / scale, height: grip, cursor: "ns-resize" }
        : { left: rect.left + rect.width - grip / 2, top: rect.top + rect.height / 2 - 24 / scale, width: grip, height: 48 / scale, cursor: "ew-resize" }
    return (
        <div ref={rootRef} data-landing-ui style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147483001 }}>
            <div data-landing-ui className="absolute border border-dashed border-primary" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderWidth: 1 / scale, pointerEvents: "none" }} />
            <div
                data-landing-ui
                data-testid="landing-resize-handle"
                role="slider"
                aria-label={`${field.label} — arraste para mudar`}
                aria-valuetext={drag?.label ?? describe(options.find((option) => option.token === (editor.device === "desktop" ? (value.lg ?? value.base) : value.base)) ?? null)}
                tabIndex={-1}
                title={`${field.label} — arraste para mudar`}
                className="absolute flex items-center justify-center rounded-full border border-primary bg-background shadow-sm"
                style={{ ...style, pointerEvents: "auto", touchAction: "none" }}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
            >
                <span className="rounded-full bg-primary" style={vertical ? { width: 24 / scale, height: 3 / scale } : { width: 3 / scale, height: 24 / scale }} />
            </div>
            {drag && (
                <span data-landing-ui className="absolute whitespace-nowrap rounded-sm bg-foreground px-1.5 font-sans font-medium text-background shadow-sm" style={{ left: rect.left + rect.width / 2, top: rect.top + rect.height + grip, fontSize: font, lineHeight: 1.6, transform: "translateX(-50%)", pointerEvents: "none" }}>
                    {drag.label}
                </span>
            )}
        </div>
    )
}
