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

const base = { defaultEnvironment: "externo", streamsDebugOverPusher: true, publicFields: [], secretFields: [] } as const
const registry = createIntegrationRegistry({
    integrations: [
        defineIntegration({ ...base, id: "ai", name: "Inteligência Artificial", description: "Hub", path: "ia" }),
        defineIntegration({ ...base, id: "ai_gemini", name: "Gemini", description: "Provedor", parent: "ai", path: "ia/gemini" }),
        defineIntegration({ ...base, id: "exemplo", name: "Exemplo", description: "Adaptador do app" }),
        defineIntegration({ ...base, id: "drive", name: "Google Drive", description: "Arquivos", status: "in-development" }),
    ],
})

const health = { status: "ok", checkedAt: null, latencyMs: null, message: null } as const
const item = (id: string, name: string, path: string, extra: Partial<IntegrationListItemDto> = {}): IntegrationListItemDto =>
    ({ id, name, description: name, environment: "externo", debugMode: false, health, path, configured: true, ...extra }) as IntegrationListItemDto

function renderCentral(slug: string[], clients = [] as ReturnType<typeof defineIntegrationClient>[]) {
    const list = [item("ai", "Inteligência Artificial", "/integracoes/ia"), item("ai_gemini", "Gemini", "/integracoes/ia/gemini", { parent: "ai" }), item("exemplo", "Exemplo", "/integracoes/exemplo", { configured: false })]
    const api = { get: vi.fn(async () => ({ data: { success: true, data: list } })), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} clients={clients} api={api}>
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

    it("abre a página própria declarada pelo adaptador (subcaminho com parâmetro)", async () => {
        const Page = ({ params }: { params: Record<string, string> }) => <p>Central {params.id}</p>
        renderCentral(["ia", "centrais", "c42"], [defineIntegrationClient({ id: "ai", pages: [{ path: "centrais/:id", component: Page }] })])
        expect(await screen.findByText("Central c42")).toBeTruthy()
    })

    it("caminho desconhecido mostra o aviso de não encontrada", () => {
        renderCentral(["nao-existe"])
        expect(screen.getByText(/Integração não encontrada/)).toBeTruthy()
    })
})
