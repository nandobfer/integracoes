/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

/**
 * MON-15: a altura do editor da Landing Page vem da medição da área visível do `<main>` que rola (a partir do topo da
 * caixa), não de `100dvh`; carregando e editor montado usam a mesma caixa; o mínimo é 560 px em `lg` e 400 px abaixo; o
 * rodapé "Desfazer"/"Salvar" da central some só para quem declara `formActions: false`. O leiaute real fica nos testes
 * de navegador (`landing-editor-height.browser.test.tsx`); aqui as medidas são injetadas.
 */

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/link.js", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/integracoes/landing", useSearchParams: () => new URLSearchParams() }))
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => null }))
// A prévia em iframe não importa aqui: só a caixa em volta dela.
vi.mock("../../src/integrations/landing/react/editor/PreviewFrame", async (original) => {
    const actual = await original<typeof import("../../src/integrations/landing/react/editor/PreviewFrame")>()
    return { ...actual, PreviewFrame: () => <div data-testid="landing-preview-container" /> }
})

import { LANDING_EDITOR_MIN_HEIGHT, LandingEditorScreen } from "../../src/integrations/landing/react/editor/LandingEditor"
import { defineLandingView } from "../../src/integrations/landing/render"
import type { LandingEditorStateDto } from "../../src/integrations/landing"
import { createIntegrationRegistry } from "../../src/core/registry"
import { defineIntegration } from "../../src/core/definition"
import { FULL_CAPABILITIES, type IntegrationDetailDto } from "../../src/core/dto"
import { defineIntegrationClient, type IntegrationClientAdapter } from "../../src/react/adapter"
import { EditorForm } from "../../src/react/central/detail/EditorForm"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { landingIntegration } from "../../src/integrations/landing"
import { landingClient } from "../../src/integrations/landing/react"
import { factory, testModel } from "./fixtures"

/** Medidas injetadas: altura do `<main>` e topo da caixa (o `<main>` começa em 0, `py-6` = 24 px). */
const layout = { mainHeight: 900, boxTop: 168, wide: true }
const observers: ResizeObserverCallback[] = []

class FakeResizeObserver {
    constructor(private callback: ResizeObserverCallback) {
        observers.push(callback)
    }
    observe() {}
    unobserve() {}
    disconnect() {}
}

/** O que o navegador entregaria ao mudar de tamanho: o callback de cada observador. */
function resize() {
    act(() => {
        for (const callback of observers) callback([], {} as ResizeObserver)
    })
}

const testid = (element: Element) => (element as HTMLElement).dataset?.testid

beforeEach(() => {
    observers.length = 0
    Object.assign(layout, { mainHeight: 900, boxTop: 168, wide: true })
    vi.stubGlobal("ResizeObserver", FakeResizeObserver)
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({ matches: query === "(min-width: 1024px)" && layout.wide, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList)
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
        return testid(this) === "main" ? layout.mainHeight : 0
    })
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const top = testid(this) === "landing-editor-box" ? layout.boxTop : 0
        return { top, bottom: top, left: 0, right: 0, width: 0, height: 0, x: 0, y: top, toJSON: () => ({}) } as DOMRect
    })
})
afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

const view = defineLandingView<unknown>({ Page: ({ children }) => <div>{children}</div>, sections: {}, blocks: {} })
const state = (): LandingEditorStateDto => ({
    capacidades: { ver: true, editar: true, ia: false, publicar: true },
    vigente: null,
    historico: [],
    documentoVigente: factory(),
    rascunho: { documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
})

function Shell({ children }: { children: ReactNode }) {
    return (
        <main data-testid="main" style={{ overflowY: "auto", paddingTop: "24px", paddingBottom: "24px" }}>
            <div>{children}</div>
        </main>
    )
}

/** Estado do editor (`GET /integrations/landing/editor`) que o teste entrega quando quiser. */
const api = { state: vi.fn<() => Promise<LandingEditorStateDto>>() }
const ok = (data: unknown) => ({ data: { success: true, data } })
const screenHttp = {
    get: vi.fn(async (url: string) => (url.endsWith("/landing/editor") ? ok(await api.state()) : ok([]))),
    post: vi.fn(async () => ok({ hash: "h", css: "", classesInvalidas: [] })),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
} as unknown as IntegrationsHttpClient

function mountScreen() {
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [landingIntegration()] })} api={screenHttp}>
                <Shell>
                    <LandingEditorScreen options={{ model: testModel(), view, previewContext: null }} />
                </Shell>
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

const box = () => screen.getByTestId("landing-editor-box")
const classes = (root: HTMLElement) => [root, ...root.querySelectorAll("*")].map((element) => element.getAttribute("class") ?? "").join(" ")

describe("caixa do editor da Landing Page (MON-15)", () => {
    it("carregando: altura = área visível do <main> − padding − topo da caixa, sem 100dvh", async () => {
        api.state.mockReturnValue(new Promise(() => undefined))
        const { container } = mountScreen()
        await screen.findByRole("status", { name: "Carregando a prévia" })
        // 900 − 24 − 24 − (168 − 24) = 708
        expect(box().style.height).toBe("708px")
        expect(box().contains(screen.getByRole("status", { name: "Carregando a prévia" }))).toBe(true)
        expect(classes(container)).not.toMatch(/100dvh|min-h-\[560px\]/)
    })

    it("editor montado: a mesma caixa (o mesmo nó) e o editor ocupa h-full dela", async () => {
        let resolve: (value: LandingEditorStateDto) => void = () => undefined
        api.state.mockReturnValue(new Promise<LandingEditorStateDto>((done) => (resolve = done)))
        const { container } = mountScreen()
        await screen.findByRole("status", { name: "Carregando a prévia" })
        const loadingBox = box()
        await act(async () => resolve(state()))
        const editor = await screen.findByTestId("landing-editor")
        expect(box()).toBe(loadingBox)
        expect(box().style.height).toBe("708px")
        expect(box().contains(editor)).toBe(true)
        expect(editor.className).toMatch(/\bh-full\b/)
        expect(classes(container)).not.toMatch(/100dvh/)
    })

    it("o que fica acima cresce ou a janela muda: recalcula pela nova medida", async () => {
        api.state.mockReturnValue(new Promise(() => undefined))
        mountScreen()
        await screen.findByRole("status", { name: "Carregando a prévia" })
        layout.boxTop = 248
        resize()
        await waitFor(() => expect(box().style.height).toBe("628px"))
        layout.mainHeight = 1000
        window.dispatchEvent(new Event("resize"))
        await waitFor(() => expect(box().style.height).toBe("728px"))
    })

    it.each([
        ["lg", true, LANDING_EDITOR_MIN_HEIGHT.lg],
        ["abaixo de lg", false, LANDING_EDITOR_MIN_HEIGHT.base],
    ])("área visível pequena (%s): vale o mínimo", async (_label, wide, min) => {
        expect(LANDING_EDITOR_MIN_HEIGHT).toEqual({ base: 400, lg: 560 })
        Object.assign(layout, { mainHeight: 300, wide })
        api.state.mockReturnValue(new Promise(() => undefined))
        mountScreen()
        await screen.findByRole("status", { name: "Carregando a prévia" })
        expect(box().style.height).toBe(`${min}px`)
    })
})

describe("rodapé \"Desfazer\"/\"Salvar\" da central (formActions)", () => {
    const plain = defineIntegration({ id: "exemplo", name: "Exemplo", description: "", streamsDebugOverPusher: false, publicFields: [], secretFields: [] })
    const registry = createIntegrationRegistry({ integrations: [plain, landingIntegration()] })
    const http = { get: vi.fn(() => new Promise(() => undefined)), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient

    function mountForm(id: string, clients: IntegrationClientAdapter[]) {
        const def = registry.require(id)
        const data = { id, capabilities: FULL_CAPABILITIES } as unknown as IntegrationDetailDto
        const props = { def, data, draft: { publicValues: {}, secretValues: {} }, setDraft: vi.fn(), dirty: false, pending: false, onSave: vi.fn(async () => true), onUndo: vi.fn(), readOnly: false, capabilities: FULL_CAPABILITIES }
        return render(
            <QueryClientProvider client={new QueryClient()}>
                <IntegrationsProvider registry={registry} clients={clients} api={http}>
                    <EditorForm {...(props as unknown as Parameters<typeof EditorForm>[0])} />
                </IntegrationsProvider>
            </QueryClientProvider>,
        )
    }

    it("padrão: o rodapé continua (as outras integrações não mudam)", () => {
        mountForm("exemplo", [defineIntegrationClient({ id: "exemplo", cards: () => <p>cartão</p> })])
        expect(screen.getByRole("button", { name: /Salvar/ })).toBeTruthy()
        expect(screen.getByRole("button", { name: /Desfazer/ })).toBeTruthy()
    })

    it("formActions: false esconde o rodapé", () => {
        mountForm("exemplo", [defineIntegrationClient({ id: "exemplo", cards: () => <p>cartão</p>, formActions: false })])
        expect(screen.getByText("cartão")).toBeTruthy()
        expect(screen.queryByRole("button", { name: /Salvar/ })).toBeNull()
        expect(screen.queryByRole("button", { name: /Desfazer/ })).toBeNull()
    })

    it("landingClient({ editor }) declara formActions: false e a Landing fica sem o rodapé", () => {
        expect(landingClient({ editor: { model: testModel(), view, previewContext: null } }).formActions).toBe(false)
        mountForm("landing", [landingClient({ editor: { model: testModel(), view, previewContext: null } })])
        expect(screen.queryByRole("button", { name: /Salvar/ })).toBeNull()
    })
})
