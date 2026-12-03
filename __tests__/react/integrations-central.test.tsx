/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { defineIntegration } from "../../src/core/definition"
import { createIntegrationRegistry } from "../../src/core/registry"
import type { IntegrationListItemDto } from "../../src/core/dto"
import { defineIntegrationClient } from "../../src/react/adapter"
import { IntegrationsCentral } from "../../src/react/central/IntegrationsCentral"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/integracoes", useSearchParams: () => new URLSearchParams() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const base = { streamsDebugOverPusher: true, publicFields: [], secretFields: [] } as const
const registry = createIntegrationRegistry({
    integrations: [
        defineIntegration({ ...base, id: "ai", name: "Inteligência Artificial", description: "Hub", path: "ia" }),
        defineIntegration({ ...base, id: "ai_gemini", name: "Gemini", description: "Provedor", parent: "ai", path: "ia/gemini" }),
        defineIntegration({ ...base, id: "exemplo", name: "Exemplo", description: "Adaptador do app", icon: "plug" }),
        defineIntegration({ ...base, id: "drive", name: "Google Drive", description: "Arquivos", status: "in-development" }),
    ],
})

const health = { status: "ok", checkedAt: null, latencyMs: null, message: null } as const
const item = (id: string, name: string, path: string, extra: Partial<IntegrationListItemDto> = {}): IntegrationListItemDto =>
    ({ id, name, description: name, source: "library", health, path, configured: true, ...extra }) as IntegrationListItemDto

const exemploDetail = {
    id: "exemplo",
    name: "Exemplo",
    description: "Adaptador do app",
    definition: registry.get("exemplo"),
    publicValues: {},
    secrets: {},
    encryptionKeyConfigured: true,
    stored: true,
    health,
    swaggerUrl: null,
    explorerAuth: null,
}

const PlugIcon = (props: { className?: string }) => <svg data-testid="icon-plug" {...props} />

/** Provedores criados em tempo de execução (filhos dinâmicos do hub `ai`, fora do registro do app), como os customizados de IA. */
const dynamicDefinitions = [
    defineIntegration({ ...base, id: "ai_custom_a", kind: "ai-custom-provider", name: "Provedor A", description: "Em https://a.exemplo/v1", parent: "ai", path: "ia/custom-a" }),
    defineIntegration({ ...base, id: "ai_custom_b", kind: "ai-custom-provider", name: "Provedor B", description: "Em https://b.exemplo/v1", parent: "ai", path: "ia/custom-b" }),
]
const dynamicItems = dynamicDefinitions.map((def) => item(def.id, def.name, `/integracoes/${def.path}`, { parent: "ai", kind: def.kind }))
const dynamicDetail = (def: (typeof dynamicDefinitions)[number]) => ({ ...exemploDetail, id: def.id, name: def.name, description: def.description, definition: def })

function renderCentral(slug: string[], clients = [] as ReturnType<typeof defineIntegrationClient>[], extra: Partial<Parameters<typeof IntegrationsProvider>[0]> = {}) {
    const list = [item("ai", "Inteligência Artificial", "/integracoes/ia"), item("ai_gemini", "Gemini", "/integracoes/ia/gemini", { parent: "ai" }), item("exemplo", "Exemplo", "/integracoes/exemplo", { configured: false, source: "app", icon: "plug" }), item("ai_logo", "Com logo", "/integracoes/ai_logo", { icon: "https://exemplo.com/logo.svg" }), ...dynamicItems]
    const get = vi.fn(async (url: string) => {
        if (url === "/integrations") return { data: { success: true, data: list } }
        if (url === "/integrations/exemplo") return { data: { success: true, data: exemploDetail } }
        const dynamic = dynamicDefinitions.find((def) => url === `/integrations/${def.id}`)
        if (dynamic) return { data: { success: true, data: dynamicDetail(dynamic) } }
        return { data: { success: true, data: [] } }
    })
    const api = { get, post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} clients={clients} api={api} icons={{ plug: PlugIcon }} {...extra}>
                <IntegrationsCentral slug={slug} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

describe("IntegrationsCentral", () => {
    it("lista só as integrações de primeiro nível e marca as em desenvolvimento", async () => {
        renderCentral([])
        expect((await screen.findAllByText("Exemplo")).length).toBeGreaterThan(0)
        expect(screen.getAllByText("Inteligência Artificial").length).toBeGreaterThan(0)
        expect(screen.queryByText("Gemini")).toBeNull()
        expect(screen.getAllByText("Google Drive").length).toBeGreaterThan(0)
        expect(screen.getAllByText(/Em desenvolvimento/i).length).toBeGreaterThan(0)
    })

    it("o badge mostra a origem do adaptador e o debug fica sempre disponível", async () => {
        renderCentral([])
        expect((await screen.findAllByText("Biblioteca")).length).toBe(2)
        expect(screen.getByText("Próprio")).toBeTruthy()
        expect(screen.queryByText("Interno")).toBeNull()
        expect(screen.queryByText("Externo")).toBeNull()
        const debugButtons = screen.getAllByRole("button", { name: "Debug" })
        expect(debugButtons).toHaveLength(3)
        for (const button of debugButtons) expect(button.hasAttribute("disabled")).toBe(false)
    })

    it("mostra o ícone declarado: componente registrado pelo nome ou imagem da URL", async () => {
        const { container } = renderCentral([])
        const row = (await screen.findAllByText("Exemplo"))[0]!.closest("li")!
        expect(row.querySelector('[data-testid="icon-plug"]')).toBeTruthy()
        const logoRow = screen.getAllByText("Com logo")[0]!.closest("li")!
        expect(logoRow.querySelector("img")?.getAttribute("src")).toBe("https://exemplo.com/logo.svg")
        expect(screen.getAllByText("Inteligência Artificial")[0]!.closest("li")!.querySelector("img, svg[data-testid]")).toBeNull()
        expect(container).toBeTruthy()
    })

    it("o cabeçalho da página mostra o ícone da integração", async () => {
        renderCentral(["exemplo"])
        expect(await screen.findByText("Documentação da API")).toBeTruthy()
        expect(screen.getByRole("heading", { level: 1 }).querySelector('[data-testid="icon-plug"]')).toBeTruthy()
    })

    it("o editor padrão não tem Ambiente nem Modo debug", async () => {
        renderCentral(["exemplo"])
        expect(await screen.findByText("Documentação da API")).toBeTruthy()
        expect(screen.queryByText("Ambiente")).toBeNull()
        expect(screen.queryByText(/Modo debug/)).toBeNull()
        expect(screen.queryByRole("switch", { name: "Modo debug" })).toBeNull()
    })

    it("abre a página própria declarada pelo adaptador (subcaminho com parâmetro)", async () => {
        const Page = ({ params }: { params: Record<string, string> }) => <p>Central {params.id}</p>
        renderCentral(["ia", "centrais", "c42"], [defineIntegrationClient({ id: "ai", pages: [{ path: "centrais/:id", component: Page }] })])
        expect(await screen.findByText("Central c42")).toBeTruthy()
    })

    it("caminho desconhecido mostra o aviso de não encontrada", () => {
        renderCentral(["nao-existe"])
        expect(screen.getByText(/Integração não encontrada/)).toBeTruthy()
    })

    it("com `slots.notFound`, o caminho desconhecido mostra a 404 do app", () => {
        renderCentral(["nao-existe"], [], { slots: { notFound: <p>Página 404 do app</p> } })
        expect(screen.getByText("Página 404 do app")).toBeTruthy()
        expect(screen.queryByText(/Integração não encontrada/)).toBeNull()
    })

    it("com o roteador de abas do app, o subcaminho abre a página da integração e a aba vem do caminho", async () => {
        const requests: Array<{ basePath: string; tabs: readonly string[] }> = []
        const tabRoute = <T extends string>(request: { basePath: string; tabs: readonly T[]; fallback: T }) => {
            requests.push(request)
            return { tab: request.tabs[1] ?? request.fallback, requestTab: vi.fn(), pendingTab: null, confirmDiscard: vi.fn(), cancelDiscard: vi.fn() }
        }
        const { useIntegrationTab } = await import("../../src/react/central/tabs/useIntegrationTab")
        const Editor = () => {
            const { tab } = useIntegrationTab(["geral", "avancado"] as const, "geral", false, () => undefined)
            return <p>Aba {tab}</p>
        }
        renderCentral(["exemplo", "avancado"], [defineIntegrationClient({ id: "exemplo", editor: Editor })], { tabRoute })
        expect(await screen.findByText("Aba avancado")).toBeTruthy()
        expect(requests.at(-1)?.basePath).toBe("/integracoes/exemplo")
    })
})

/**
 * OPE-250: a página de um provedor criado em tempo de execução (`ia/custom-<slug>`) é resolvida pela lista do servidor,
 * já que o registro do app não o conhece: cada caminho abre o provedor certo, e um slug inexistente continua não encontrado.
 */
describe("IntegrationsCentral: integrações criadas em tempo de execução (OPE-250)", () => {
    it.each([
        ["custom-a", "Provedor A"],
        ["custom-b", "Provedor B"],
    ])("/integracoes/ia/%s abre a página de %s", async (segment, name) => {
        renderCentral(["ia", segment])
        expect((await screen.findByRole("heading", { level: 1 })).textContent).toContain(name)
    })

    it("com o roteador de abas, a aba no caminho (`custom-a/modelos`) abre o provedor dela", async () => {
        const tabRoute = <T extends string>(request: { tabs: readonly T[]; fallback: T }) => ({ tab: request.fallback, requestTab: vi.fn(), pendingTab: null, confirmDiscard: vi.fn(), cancelDiscard: vi.fn() })
        renderCentral(["ia", "custom-a", "modelos"], [], { tabRoute })
        expect((await screen.findByRole("heading", { level: 1 })).textContent).toContain("Provedor A")
    })

    it("slug inexistente mostra o aviso de não encontrada depois de a lista carregar", async () => {
        renderCentral(["ia", "custom-inexistente"])
        expect(await screen.findByText(/Integração não encontrada/)).toBeTruthy()
    })
})
