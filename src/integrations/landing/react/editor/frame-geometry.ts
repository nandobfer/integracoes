"use client"

import { useEffect, useState } from "react"

/**
 * Geometria da prévia (dentro do iframe): retângulos de seções e blocos em coordenadas da PÁGINA (somam a rolagem),
 * remedidos a cada rolagem, mudança de tamanho ou de conteúdo (um quadro por vez).
 */

export interface PageRect {
    left: number
    top: number
    width: number
    height: number
}

export interface FrameRects {
    blocks: Map<string, PageRect>
    sections: Map<string, PageRect>
    page: { width: number; height: number; scrollY: number; viewportHeight: number }
}

const EMPTY: FrameRects = { blocks: new Map(), sections: new Map(), page: { width: 0, height: 0, scrollY: 0, viewportHeight: 0 } }

export function pageRect(element: Element): PageRect {
    const rect = element.getBoundingClientRect()
    const view = element.ownerDocument.defaultView
    return { left: rect.left + (view?.scrollX ?? 0), top: rect.top + (view?.scrollY ?? 0), width: rect.width, height: rect.height }
}

export function measureFrame(doc: Document): FrameRects {
    const blocks = new Map<string, PageRect>()
    const sections = new Map<string, PageRect>()
    doc.querySelectorAll<HTMLElement>("[data-landing-block]").forEach((element) => {
        // O mesmo bloco pode aparecer duas vezes (ex.: topo no desktop e no menu do celular): vale o visível.
        const rect = pageRect(element)
        if (rect.width === 0 && rect.height === 0 && blocks.has(element.dataset.landingBlock!)) return
        blocks.set(element.dataset.landingBlock!, rect)
    })
    doc.querySelectorAll<HTMLElement>("[data-landing-section]").forEach((element) => sections.set(element.dataset.landingSection!, pageRect(element)))
    const view = doc.defaultView
    return { blocks, sections, page: { width: doc.documentElement.clientWidth, height: doc.documentElement.scrollHeight, scrollY: view?.scrollY ?? 0, viewportHeight: view?.innerHeight ?? 0 } }
}

const key = (rects: FrameRects) =>
    JSON.stringify([[...rects.blocks], [...rects.sections], rects.page])

function sameRects(a: FrameRects, b: FrameRects): boolean {
    return a.blocks.size === b.blocks.size && a.sections.size === b.sections.size && key(a) === key(b)
}

/** Retângulos atualizados da prévia. `version` força remedir (documento mudou). */
export function useFrameRects(doc: Document | null, version: unknown): FrameRects {
    const [rects, setRects] = useState<FrameRects>(EMPTY)
    useEffect(() => {
        if (!doc?.defaultView) return
        const view = doc.defaultView
        let frame = 0
        const schedule = () => {
            if (frame) return
            frame = view.requestAnimationFrame(() => {
                frame = 0
                const next = measureFrame(doc)
                setRects((previous) => (sameRects(previous, next) ? previous : next))
            })
        }
        schedule()
        view.addEventListener("scroll", schedule, { passive: true })
        view.addEventListener("resize", schedule)
        const resize = new ResizeObserver(schedule)
        resize.observe(doc.body)
        // Mudanças nas camadas do próprio editor não contam (senão medir → redesenhar → medir não para).
        const outsideUi = (node: Node) => {
            const element = node.nodeType === 1 ? (node as Element) : node.parentElement
            return !element?.closest("[data-landing-ui]")
        }
        const mutation = new MutationObserver((records) => {
            if (records.some((record) => outsideUi(record.target))) schedule()
        })
        mutation.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "style"] })
        void doc.fonts?.ready.then(schedule)
        return () => {
            if (frame) view.cancelAnimationFrame(frame)
            view.removeEventListener("scroll", schedule)
            view.removeEventListener("resize", schedule)
            resize.disconnect()
            mutation.disconnect()
        }
    }, [doc, version])
    return rects
}
