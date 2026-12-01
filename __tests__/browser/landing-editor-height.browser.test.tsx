import "./tailwind.css"

import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { page } from "vitest/browser"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { landingIntegration } from "../../src/integrations/landing"
import type { LandingEditorStateDto } from "../../src/integrations/landing"
import { defineLandingView, LandingText } from "../../src/integrations/landing/render"
import { factory, testModel } from "../landing/fixtures"

/**
 * MON-15 no Chromium real: o editor da Landing Page dentro da central ocupa exatamente a área visível do `<main>` que
 * rola (casca do app com `py-6` e um cabeçalho acima), sem rolagem sobrando nem faixa vazia abaixo do quadro, no
 * carregando e no editor montado, no desktop e no celular. Antes, a altura era `calc(100dvh - 11rem)` e o rodapé
 * "Desfazer"/"Salvar" da central ficava embaixo.
 */

vi.hoisted(() => Object.assign(globalThis, { process: { env: {} } }))
vi.mock("next/navigation.js", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/landing", useSearchParams: () => new URLSearchParams() }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/landing", useSearchParams: () => new URLSearchParams() }))
vi.mock("next/link.js", () => {
    const Link = ({ href, children, ...props }: { href: string; children?: ReactNode }) => (
        <a href={href} {...props}>
            {children}
        </a>
    )
    return Object.assign(Link, { default: Link })
})
// Cabeçalho da integração com altura controlada pelo teste (o de verdade varia com a largura e o app).
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => <div data-testid="cabecalho" style={{ height: 120 }} /> }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() } }))

import { EditorForm } from "../../src/react/central/detail/EditorForm"
import { landingClient } from "../../src/integrations/landing/react"
import { FULL_CAPABILITIES, type IntegrationDetailDto } from "../../src/core/dto"

const registry = createIntegrationRegistry({ integrations: [landingIntegration()] })
const view = defineLandingView<unknown>({
    Page: ({ children }) => <div>{children}</div>,
    sections: {},
    blocks: { titulo: ({ block }) => <LandingText as="h2" field="texto" value={String(block.conteudo.texto)} />, texto: ({ block }) => <LandingText as="p" field="texto" value={String(block.conteudo.texto)} /> },
})
const state = (): LandingEditorStateDto => ({
    capacidades: { ver: true, editar: true, ia: false, publicar: true },
    vigente: null,
    historico: [],
    documentoVigente: factory(),
    rascunho: { documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
})

function http(loaded: boolean): IntegrationsHttpClient {
    const ok = (data: unknown) => ({ data: { success: true, data } })
    const get = vi.fn(async (url: string) => {
        if (url.endsWith("/landing/editor")) return loaded ? ok(state()) : new Promise(() => undefined)
        if (url.endsWith("/landing/locks")) return ok([])
        return ok(null)
    })
    const post = vi.fn(async (url: string) => (url.endsWith("/draft/css") ? ok({ hash: "h", css: "", classesInvalidas: [] }) : ok({ ok: true })))
    return { get, post, patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
}

afterEach(() => cleanup())

/** Casca como a do app: área que rola (`relative`, como o `<main>` do `AppShell`) com `py-6`, o formulário da central e, nele, o editor da Landing. */
function mount(loaded: boolean, mainHeight: number) {
    const def = registry.require("landing")
    const data = { id: "landing", capabilities: FULL_CAPABILITIES } as unknown as IntegrationDetailDto
    const props = { def, data, draft: { publicValues: {}, secretValues: {} }, setDraft: vi.fn(), dirty: false, pending: false, onSave: vi.fn(async () => true), onUndo: vi.fn(), readOnly: false, capabilities: FULL_CAPABILITIES }
    const clients = [landingClient({ editor: { model: testModel(), view, previewContext: null } })]
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} clients={clients} api={http(loaded)}>
                <main data-testid="main" style={{ position: "relative", height: mainHeight, overflowY: "auto", padding: "24px 16px" }}>
                    <EditorForm {...(props as unknown as Parameters<typeof EditorForm>[0])} />
                </main>
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
    const main = screen.getByTestId("main")
    const box = () => screen.getByTestId("landing-editor-box")
    return { main, box }
}

/** Fim da caixa do editor = fim da área de conteúdo do `<main>` (sem o padding de baixo). */
function contentBottom(main: HTMLElement) {
    return main.getBoundingClientRect().bottom - 24
}

describe("altura do editor da Landing Page (Chromium, MON-15)", () => {
    it.each([
        ["desktop 1440", 1440, 900],
        ["celular 390", 390, 844],
    ])("%s: carregando e editor montado preenchem a área visível, sem rolagem sobrando", async (_label, width, height) => {
        await page.viewport(width, height)
        const { main, box } = mount(true, height - 64)
        // Carregando: já na caixa medida.
        await waitFor(() => expect(main.scrollHeight).toBe(main.clientHeight))
        await screen.findByTestId("landing-editor")
        await waitFor(() => expect(screen.getByTestId("landing-preview-frame")).toBeTruthy())
        expect(main.scrollHeight).toBe(main.clientHeight)
        expect(Math.abs(box().getBoundingClientRect().bottom - contentBottom(main))).toBeLessThanOrEqual(1)
        // O editor preenche a caixa; a prévia não rola por fora do iframe.
        const editor = screen.getByTestId("landing-editor")
        expect(Math.abs(editor.getBoundingClientRect().height - box().getBoundingClientRect().height)).toBeLessThanOrEqual(1)
        const preview = screen.getByTestId("landing-preview-container")
        expect(preview.scrollHeight).toBeLessThanOrEqual(preview.clientHeight)
        // Rodapé "Desfazer"/"Salvar" da central não aparece no editor da Landing.
        expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
    })

    it("absoluto no fim do painel lateral (o `<select>` escondido do Radix) não estica a rolagem da página", async () => {
        await page.viewport(1440, 900)
        const { main } = mount(true, 836)
        await screen.findByTestId("landing-editor")
        // Conteúdo longo no painel e, no fim dele, um absoluto como o `<select aria-hidden>` que o Radix põe ao lado do gatilho.
        const panel = screen.getByTestId("landing-side-panel-scroll")
        const tall = document.createElement("div")
        tall.style.height = "2000px"
        const hidden = document.createElement("select")
        hidden.setAttribute("aria-hidden", "true")
        Object.assign(hidden.style, { position: "absolute", width: "1px", height: "36px" })
        panel.append(tall, hidden)
        await waitFor(() => expect(main.scrollHeight).toBe(main.clientHeight))
        // O painel rola por dentro (e leva o absoluto junto).
        expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight)
        panel.scrollTop = panel.scrollHeight
        expect(main.scrollHeight).toBe(main.clientHeight)
        tall.remove()
        hidden.remove()
    })

    it("carregando e editor montado têm a mesma altura (sem pulo)", async () => {
        await page.viewport(1440, 900)
        const { box } = mount(false, 836)
        await screen.findByRole("status", { name: "Carregando a prévia" })
        const loading = box().getBoundingClientRect().height
        cleanup()
        const loaded = mount(true, 836)
        await screen.findByTestId("landing-editor")
        expect(loaded.box().getBoundingClientRect().height).toBe(loading)
    })

    it("o cabeçalho acima muda de altura: a caixa recalcula e continua sem rolagem", async () => {
        await page.viewport(1440, 900)
        const { main, box } = mount(false, 836)
        await waitFor(() => expect(main.scrollHeight).toBe(main.clientHeight))
        const before = box().getBoundingClientRect().height
        screen.getByTestId("cabecalho").style.height = "200px"
        await waitFor(() => expect(box().getBoundingClientRect().height).toBe(before - 80))
        expect(main.scrollHeight).toBe(main.clientHeight)
    })

    it("área visível menor que o mínimo: vale o mínimo (560 no desktop) e só aí a página rola", async () => {
        await page.viewport(1440, 900)
        const { main, box } = mount(false, 450)
        await waitFor(() => expect(box().getBoundingClientRect().height).toBe(560))
        expect(main.scrollHeight).toBeGreaterThan(main.clientHeight)
    })
})
