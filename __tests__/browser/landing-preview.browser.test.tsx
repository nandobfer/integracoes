import "./tailwind.css"

import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, waitFor } from "@testing-library/react"
import { PreviewFrame, type LandingZoom } from "../../src/integrations/landing/react/editor/PreviewFrame"
import type { LandingDevice } from "../../src/integrations/landing/document/tokens"
import { dragSpacing, snapThreshold } from "../../src/integrations/landing/react/editor/snap"

/**
 * Prévia do editor num navegador de verdade: o iframe tem a largura do aparelho (as media queries reagem à largura do
 * Celular), o zoom escala o quadro e as coordenadas de dentro do iframe são as da página (não as da tela).
 */

afterEach(cleanup)

function Harness({ device, zoom, onReady }: { device: LandingDevice; zoom: LandingZoom; onReady(doc: Document | null, scale: number): void }) {
    const [scale, setScale] = useState(1)
    const [doc, setDoc] = useState<Document | null>(null)
    if (doc) onReady(doc, scale)
    return (
        <div style={{ width: 1000, height: 700 }}>
            <PreviewFrame device={device} zoom={zoom} css="" editableMode label="Prévia" onDocument={setDoc} onScale={setScale}>
                <div id="alvo" style={{ height: 3000 }}>
                    <p id="marca" style={{ marginTop: 500 }}>
                        Página
                    </p>
                </div>
            </PreviewFrame>
        </div>
    )
}

async function mount(device: LandingDevice, zoom: LandingZoom) {
    let ready: { doc: Document; scale: number } | null = null
    render(<Harness device={device} zoom={zoom} onReady={(doc, scale) => (ready = doc ? { doc, scale } : null)} />)
    const frame = () => document.querySelector<HTMLIFrameElement>('[data-testid="landing-preview-frame"]')!
    // O documento vale o que está no iframe agora (o do primeiro aviso pode ser o `about:blank` trocado no carregamento).
    await waitFor(() => expect(frame()?.contentDocument?.getElementById("marca")).toBeTruthy())
    return { frame: frame(), get: () => ({ doc: frame().contentDocument!, scale: ready?.scale ?? 1 }) }
}

describe("prévia da Landing Page (iframe)", () => {
    it("Celular: o iframe tem 390 px e as media queries de dentro veem 390 px (lg: desligado)", async () => {
        const { frame, get } = await mount("celular", 1)
        const win = get().doc.defaultView!
        // Largura do aparelho (a borda do quadro pode tirar 1 px de cada lado).
        expect(Math.abs(win.innerWidth - 390)).toBeLessThanOrEqual(2)
        expect(Math.abs(frame.offsetWidth - 390)).toBeLessThanOrEqual(2)
        expect(win.matchMedia("(min-width: 1024px)").matches).toBe(false)
    })

    it("Desktop: 1440 px por dentro; 'Ajustar à largura' escala o quadro para caber no contêiner", async () => {
        const { frame, get } = await mount("desktop", "ajustar")
        const win = get().doc.defaultView!
        expect(Math.abs(win.innerWidth - 1440)).toBeLessThanOrEqual(2)
        expect(win.matchMedia("(min-width: 1024px)").matches).toBe(true)
        await waitFor(() => expect(get().scale).toBeLessThan(1))
        const box = frame.getBoundingClientRect()
        expect(Math.round(box.width)).toBeLessThanOrEqual(1000)
        expect(Math.abs(get().scale - box.width / 1440)).toBeLessThan(0.01)
    })

    it("coordenadas da página dentro do iframe não mudam com o zoom (a camada do editor fica no documento do iframe)", async () => {
        const first = await mount("desktop", 1)
        const top100 = first.get().doc.getElementById("marca")!.getBoundingClientRect().top + first.get().doc.defaultView!.scrollY
        cleanup()
        const second = await mount("desktop", 0.5)
        const top50 = second.get().doc.getElementById("marca")!.getBoundingClientRect().top + second.get().doc.defaultView!.scrollY
        expect(top50).toBe(top100)
        // Na tela, o mesmo ponto fica na metade da distância.
        const frameTop = second.frame.getBoundingClientRect().top
        expect(second.frame.getBoundingClientRect().height).toBeGreaterThan(0)
        expect(frameTop).toBeGreaterThanOrEqual(0)
    })

    it("atração das guias corrigida pelo zoom: os mesmos 8 px da tela valem 16 px da página a 50%", () => {
        const steps = [
            { token: "0", px: 0 },
            { token: "400", px: 32 },
            { token: "800", px: 64 },
        ]
        expect(snapThreshold(0.5)).toBe(16)
        expect(dragSpacing({ startPx: 32, delta: 20, edgeStart: 100, guides: [134], scale: 0.5, steps }).guide).toBe(134)
        expect(dragSpacing({ startPx: 32, delta: 20, edgeStart: 100, guides: [134], scale: 1, steps }).guide).toBeNull()
    })
})
