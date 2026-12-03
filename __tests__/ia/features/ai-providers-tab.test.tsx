/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../../src/core/registry"
import type { IntegrationListItemDto } from "../../../src/core/dto"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { AI_PROVIDERS_HUB_ID } from "../../../src/integrations/ia/constants"
import { AiProvidersTab } from "../../../src/integrations/ia/features/ai/components/AiProvidersTab"

vi.mock("framer-motion", async () => (await import("../../helpers/framer-motion")).framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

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

function setup(get: (url: string) => Promise<unknown>, registry = createIntegrationRegistry({ integrations: [] })) {
    const api = { get: vi.fn(get), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={registry} api={api}>
                <AiProvidersTab />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

const listing = (items: IntegrationListItemDto[]) => async (url: string) => ({ data: { success: true, data: url === "/integrations" ? items : [] } })

/**
 * Contrato de classes e comportamento (happy-dom, sem leiaute). O leiaute real em 360/412/1024 px (rolagem horizontal,
 * botão dentro do card e da tela, largura útil do texto) é medido no Chromium em
 * `__tests__/browser/ai-providers-tab.browser.test.tsx`.
 */
describe("AiProvidersTab no celular (ZC-77)", () => {
    it("cabeçalho empilhado pela largura do card: título e descrição no bloco de texto e o botão no bloco de ações", async () => {
        const { container } = setup(listing([provider("gemini", "Gemini", true)]))
        await screen.findByText("Gemini")
        const header = container.querySelector('[data-slot="card-header-with-actions"]')
        expect(header).not.toBeNull()
        expect(header!.getAttribute("class")).toContain("@container")
        const layout = header!.querySelector('[data-slot="card-header-layout"]')!.getAttribute("class")!.split(/\s+/)
        expect(layout).toContain("flex-col")
        expect(layout).not.toContain("flex-row")
        const text = header!.querySelector('[data-slot="card-header-text"]')!
        expect(text.textContent).toContain("Provedores")
        expect(text.textContent).toContain("Os agentes escolhem entre os provedores conectados.")
        const actions = header!.querySelector('[data-slot="card-header-actions"]')!
        const button = within(actions as HTMLElement).getByRole("button", { name: "Adicionar provedor customizado" })
        expect(button.getAttribute("class")!.split(/\s+/)).not.toContain("shrink-0")
    })

    it("o botão com o rótulo inteiro abre o diálogo de provedor customizado", async () => {
        setup(listing([provider("gemini", "Gemini", true)]))
        fireEvent.click(screen.getByRole("button", { name: "Adicionar provedor customizado" }))
        const dialog = await screen.findByRole("dialog")
        expect(within(dialog).getByText("Adicionar provedor customizado")).toBeTruthy()
        expect(within(dialog).getByLabelText("Nome *")).toBeTruthy()
    })

    it("linha de provedor não configurado: nome trunca, selo não quebra, link e teste continuam acessíveis", async () => {
        setup(listing([provider("opencode", "OpenCode", false), provider("gemini", "Gemini", true)]))
        const name = await screen.findByText("OpenCode")
        expect(name.getAttribute("class")!.split(/\s+/)).toEqual(expect.arrayContaining(["truncate", "min-w-0"]))
        const badge = screen.getByText("Não configurado")
        expect(badge.getAttribute("class")!.split(/\s+/)).toEqual(expect.arrayContaining(["whitespace-nowrap", "shrink-0"]))
        expect(screen.getAllByText("Não configurado")).toHaveLength(1)
        const row = name.closest("li")!
        expect(within(row).getByRole("link").textContent).toContain("OpenCode")
        expect(within(row).getAllByRole("button").length).toBeGreaterThan(0)
    })

    it("erro ao carregar mostra o estado de erro com o cabeçalho intacto", async () => {
        setup(async () => {
            throw new Error("falhou")
        })
        expect(await screen.findByText("Não foi possível carregar os provedores")).toBeTruthy()
        expect(screen.getByRole("button", { name: "Adicionar provedor customizado" })).toBeTruthy()
    })
})

const custom = (slug: string, name: string): IntegrationListItemDto => ({
    ...provider(`ai_custom_${slug}`, name, true),
    kind: "ai-custom-provider",
    path: `/integracoes/provedores-ia/custom-${slug}`,
})

const linkOf = async (name: string) => within((await screen.findByText(name)).closest("li")!).getByRole("link").getAttribute("href")

/**
 * OPE-250: o registro do navegador é o fixo do app e não conhece os provedores customizados (`ai_custom_<slug>`, filhos
 * dinâmicos do servidor). O link de cada linha vem do `path` calculado pelo servidor; montado pelo registro, saía
 * `/integracoes/ai_custom_<slug>` e abria a 404.
 */
describe("AiProvidersTab: link da página de cada provedor (OPE-250)", () => {
    it("provedor customizado abre /integracoes/provedores-ia/custom-<slug>, não /integracoes/ai_custom_<slug>", async () => {
        setup(listing([custom("groq", "Groq")]))
        expect(await linkOf("Groq")).toBe("/integracoes/provedores-ia/custom-groq")
    })

    it("com mais de um customizado, cada linha aponta para o próprio provedor", async () => {
        setup(listing([custom("groq", "Groq"), custom("groq-2", "Groq 2")]))
        expect(await linkOf("Groq")).toBe("/integracoes/provedores-ia/custom-groq")
        expect(await linkOf("Groq 2")).toBe("/integracoes/provedores-ia/custom-groq-2")
    })

    it("provedor fixo segue com o caminho dele; sem `path` no item, o registro é a reserva", async () => {
        const registry = createIntegrationRegistry({
            integrations: ["gemini", "openai"].map((slug) => ({ id: `ai_${slug}`, name: slug, description: "", parent: AI_PROVIDERS_HUB_ID, path: `provedores-ia/${slug}`, streamsDebugOverPusher: true, publicFields: [], secretFields: [] })),
        })
        setup(listing([{ ...provider("ai_gemini", "Gemini", true), path: "/integracoes/provedores-ia/gemini" }, { ...provider("ai_openai", "OpenAI", true), path: "" }]), registry)
        expect(await linkOf("Gemini")).toBe("/integracoes/provedores-ia/gemini")
        expect(await linkOf("OpenAI")).toBe("/integracoes/provedores-ia/openai")
    })
})
