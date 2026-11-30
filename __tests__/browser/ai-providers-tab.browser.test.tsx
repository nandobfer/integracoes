import "./tailwind.css"

import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { page } from "vitest/browser"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../src/core/registry"
import type { IntegrationListItemDto } from "../../src/core/dto"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { AI_PROVIDERS_HUB_ID } from "../../src/integrations/ia/constants"
import { AiProvidersTab } from "../../src/integrations/ia/features/ai/components/AiProvidersTab"

// O `next/link` real depende de `process` (Node); no navegador basta a âncora.
vi.mock("next/link.js", () => {
    const Link = ({ href, children, ...props }: { href: string; children?: ReactNode }) => (
        <a href={href} {...props}>
            {children}
        </a>
    )
    // O `next/link.js` é CommonJS: no navegador o import padrão recebe o módulo inteiro, então o próprio módulo é o componente.
    return Object.assign(Link, { default: Link })
})

afterEach(cleanup)

const provider = (id: string, name: string, configured: boolean): IntegrationListItemDto => ({
    id,
    name,
    description: `Modelos ${name} pela API oficial, com uma descrição longa que não cabe na linha do celular.`,
    source: "library",
    parent: AI_PROVIDERS_HUB_ID,
    path: `/integracoes/ia/${id}`,
    configured,
    health: { status: configured ? "ok" : "unknown" } as IntegrationListItemDto["health"],
})

const PROVIDERS = [provider("opencode", "OpenCode", false), provider("gemini", "Gemini", true), provider("anthropic", "Anthropic", false)]

/** A tela como no app: página com respiro lateral e o card de Provedores. */
async function renderAt(width: number) {
    await page.viewport(width, 800)
    document.body.style.margin = "0"
    const get = vi.fn(async (url: string) => ({ data: { success: true, data: url === "/integrations" ? PROVIDERS : [] } }))
    const api = { get, post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const view = render(
        <main className="p-4">
            <QueryClientProvider client={client}>
                <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api}>
                    <AiProvidersTab />
                </IntegrationsProvider>
            </QueryClientProvider>
        </main>,
    )
    await screen.findByText("Anthropic")
    // Localizados pela tela, não pela estrutura do cabeçalho: o mesmo teste vale para qualquer implementação do card.
    const card = view.container.querySelector("main")!.firstElementChild as HTMLElement
    const text = screen.getByText("Provedores").parentElement!
    const button = screen.getByRole("button", { name: "Adicionar provedor customizado" })
    return { card, text, button }
}

const rect = (element: Element) => element.getBoundingClientRect()
const noHorizontalScroll = () => document.documentElement.scrollWidth <= Math.min(document.documentElement.clientWidth, window.innerWidth)

/** Leiaute real no Chromium, com o CSS do Tailwind (ZC-77: card espremido e botão para fora da tela em 360 px). */
describe("AiProvidersTab: leiaute por largura (ZC-77)", () => {
    for (const width of [360, 412]) {
        it(`${width} px: sem rolagem horizontal, cabeçalho empilhado, botão inteiro dentro do card e abrindo o diálogo`, async () => {
            const { card, text, button } = await renderAt(width)
            expect(noHorizontalScroll()).toBe(true)

            const cardBox = rect(card)
            const buttonBox = rect(button)
            expect(window.innerWidth).toBe(width)
            expect(cardBox.right).toBeLessThanOrEqual(window.innerWidth)
            expect(buttonBox.left).toBeGreaterThanOrEqual(cardBox.left)
            expect(buttonBox.right).toBeLessThanOrEqual(cardBox.right)
            expect(buttonBox.left).toBeGreaterThanOrEqual(0)
            expect(buttonBox.right).toBeLessThanOrEqual(window.innerWidth)
            // O rótulo cabe no botão (nada cortado).
            expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth)

            // Cabeçalho (primeiro bloco do card) e o próprio card sem transbordar, dentro do card e da janela.
            const header = card.firstElementChild as HTMLElement
            const headerBox = rect(header)
            expect(headerBox.left).toBeGreaterThanOrEqual(cardBox.left)
            expect(headerBox.right).toBeLessThanOrEqual(cardBox.right)
            expect(headerBox.right).toBeLessThanOrEqual(window.innerWidth)
            expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth)
            expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth)

            // Título e descrição ocupam a largura útil do cabeçalho; o botão vem embaixo, ocupando a linha.
            const content = card.clientWidth - 48
            expect(rect(text).width).toBeGreaterThanOrEqual(content - 1)
            expect(buttonBox.top).toBeGreaterThanOrEqual(rect(text).bottom)
            expect(buttonBox.width).toBeGreaterThanOrEqual(content - 1)

            // As linhas da lista também cabem no card.
            for (const row of card.querySelectorAll("li")) expect(rect(row).right).toBeLessThanOrEqual(cardBox.right + 0.5)
            const badge = screen.getAllByText("Não configurado")[0]!
            expect(rect(badge).height).toBeLessThan(30)

            fireEvent.click(button)
            const dialog = await screen.findByRole("dialog")
            expect(within(dialog).getByText("Adicionar provedor customizado")).toBeTruthy()
        })
    }

    it("1024 px: cabeçalho em linha, com texto à esquerda e o botão à direita", async () => {
        const { card, text, button } = await renderAt(1024)
        expect(noHorizontalScroll()).toBe(true)
        const textBox = rect(text)
        const buttonBox = rect(button)
        expect(buttonBox.left).toBeGreaterThanOrEqual(textBox.right)
        expect(buttonBox.top).toBeLessThan(textBox.bottom)
        expect(Math.abs(rect(card).right - 1 - 24 - buttonBox.right)).toBeLessThanOrEqual(1)
        expect(buttonBox.width).toBeLessThan(rect(card).width / 2)
    })
})
