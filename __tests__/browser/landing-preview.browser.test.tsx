import "./tailwind.css"

import { useState } from "react"
import { AnimatePresence, motion as m } from "framer-motion"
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
        const pageTop = async () => {
            let top = -1
            await waitFor(() => {
                const doc = document.querySelector<HTMLIFrameElement>('[data-testid="landing-preview-frame"]')?.contentDocument
                const mark = doc?.getElementById("marca")
                expect(mark).toBeTruthy()
                top = mark!.getBoundingClientRect().top + (doc!.defaultView?.scrollY ?? 0)
            })
            return top
        }
        await mount("desktop", 1)
        const at100 = await pageTop()
        cleanup()
        await mount("desktop", 0.5)
        expect(await pageTop()).toBe(at100)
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

/** Tamanho do contêiner controlado de fora (o editor muda de altura com a medição e com o painel lateral). */
function SizedHarness({ width, height, device, onScale }: { width: number; height: number; device: LandingDevice; onScale(scale: number): void }) {
    return (
        <div style={{ width, height }}>
            <PreviewFrame device={device} zoom="ajustar" css="" editableMode label="Prévia" onScale={onScale}>
                <div style={{ height: 3000 }}>Página</div>
            </PreviewFrame>
        </div>
    )
}

describe("altura da prévia (MON-15)", () => {
    const parts = () => ({
        container: document.querySelector<HTMLElement>('[data-testid="landing-preview-container"]')!,
        frame: document.querySelector<HTMLIFrameElement>('[data-testid="landing-preview-frame"]')!,
    })
    /** O quadro escalado cabe no contêiner: sem rolagem vertical por fora do iframe e sem faixa vazia abaixo dele. */
    function expectFits(scale: number) {
        const { container, frame } = parts()
        expect(container.scrollHeight).toBeLessThanOrEqual(container.clientHeight)
        const box = container.getBoundingClientRect()
        const quadro = frame.getBoundingClientRect()
        expect(quadro.bottom).toBeLessThanOrEqual(box.bottom + 0.5)
        // Sobra embaixo = só a metade do respiro (12 px), em pixels da tela.
        expect(box.bottom - quadro.bottom).toBeLessThanOrEqual(12.5)
        expect(Math.abs(quadro.height - frame.offsetHeight * scale)).toBeLessThan(1)
    }

    it("1000×700: o quadro preenche a altura do contêiner, que não rola na vertical", async () => {
        let scale = 1
        render(<SizedHarness width={1000} height={700} device="desktop" onScale={(value) => (scale = value)} />)
        await waitFor(() => expect(scale).toBeLessThan(1))
        expectFits(scale)
    })

    it("o contêiner muda de altura e de largura: escala e altura do iframe recalculam, sem sobra", async () => {
        let scale = 1
        const onScale = (value: number) => (scale = value)
        const view = render(<SizedHarness width={1000} height={700} device="desktop" onScale={onScale} />)
        await waitFor(() => expect(scale).toBeLessThan(1))
        const first = { scale, height: parts().frame.offsetHeight }

        view.rerender(<SizedHarness width={1000} height={500} device="desktop" onScale={onScale} />)
        await waitFor(() => expect(parts().frame.offsetHeight).toBeLessThan(first.height))
        expect(scale).toBe(first.scale)
        expectFits(scale)

        view.rerender(<SizedHarness width={600} height={700} device="desktop" onScale={onScale} />)
        await waitFor(() => expect(scale).toBeLessThan(first.scale))
        expectFits(scale)
    })

    it("Desktop ↔ Celular recalcula o quadro (o Celular cabe a 100%)", async () => {
        let scale = 1
        const onScale = (value: number) => (scale = value)
        const view = render(<SizedHarness width={1000} height={700} device="desktop" onScale={onScale} />)
        await waitFor(() => expect(scale).toBeLessThan(1))
        view.rerender(<SizedHarness width={1000} height={700} device="celular" onScale={onScale} />)
        await waitFor(() => expect(scale).toBe(1))
        expect(Math.abs(parts().frame.offsetWidth - 390)).toBeLessThanOrEqual(2)
        expectFits(scale)
    })
})

/** Página com uma entrada `whileInView` longe da dobra e um filete em laço, como o kit do app marca. */
function MotionHarness({ motionOn }: { motionOn: boolean }) {
    // Como na central: o editor fica dentro de um `AnimatePresence initial={false}` (abas da integração).
    return (
        <AnimatePresence initial={false}>
            <div key="editor" style={{ width: 1000, height: 700 }}>
                <PreviewFrame device="desktop" zoom={1} css="" editableMode={false} motion={motionOn} label="Prévia">
                    <div style={{ height: 4000 }}>
                        <span id="laco" data-landing-motion="loop" style={{ display: "block", width: 100, height: 2 }} />
                        <m.div id="entrada" data-landing-motion style={{ marginTop: 2000, height: 100 }} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.2 }}>
                            Entrada
                        </m.div>
                    </div>
                </PreviewFrame>
            </div>
        </AnimatePresence>
    )
}

/** O documento do iframe é sempre relido: o primeiro pode ser o `about:blank` trocado pelo `srcdoc` no carregamento. */
async function mountMotion(motionOn: boolean) {
    render(<MotionHarness motionOn={motionOn} />)
    const doc = () => document.querySelector<HTMLIFrameElement>('[data-testid="landing-preview-frame"]')!.contentDocument!
    const el = (id: string) => doc().getElementById(id)!
    const style = (id: string) => doc().defaultView!.getComputedStyle(el(id))
    await waitFor(() => {
        expect(doc().URL).toBe("about:srcdoc")
        expect(doc().readyState).toBe("complete")
        expect(doc().getElementById("entrada")).toBeTruthy()
    })
    return { doc, el, style }
}

describe("animações da página na prévia (switch \"Animações\")", () => {
    it("ligadas: a entrada fica escondida fora da tela e aparece ao rolar o iframe até ela; o laço continua", async () => {
        const { doc, el, style } = await mountMotion(true)
        // Fora da tela, continua escondida (a presença de fora não pula o estado inicial).
        await new Promise((resolve) => setTimeout(resolve, 400))
        expect(style("entrada").opacity).toBe("0")
        expect(doc().querySelector("style[data-landing-motion-off]")).toBeNull()
        el("entrada").scrollIntoView()
        await waitFor(() => expect(style("entrada").opacity).toBe("1"), { timeout: 3000 })
        expect(style("laco").display).toBe("block")
    })

    it("pausadas: tudo no estado final, sem transição, e o laço some", async () => {
        const { doc, style } = await mountMotion(false)
        await waitFor(() => expect(doc().querySelector("style[data-landing-motion-off]")).toBeTruthy())
        expect(style("entrada").opacity).toBe("1")
        expect(style("entrada").transform).toBe("none")
        expect(style("laco").display).toBe("none")
    })
})
