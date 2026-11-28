/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { defineIntegration } from "../../../src/core/definition"
import { createIntegrationRegistry } from "../../../src/core/registry"
import type { IntegrationListItemDto } from "../../../src/core/dto"
import { IntegrationList } from "../../../src/react/central/IntegrationList"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"

vi.mock("next/link.js", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const base = { streamsDebugOverPusher: true, publicFields: [], secretFields: [] } as const
const registry = createIntegrationRegistry({
    integrations: [
        defineIntegration({ ...base, id: "auth", name: "Autenticação", description: "Entrada" }),
        defineIntegration({ ...base, id: "meta", name: "Meta", description: "WhatsApp" }),
        defineIntegration({ ...base, id: "ai", name: "IA", description: "Hub" }),
        defineIntegration({ ...base, id: "ai_x", name: "Provedor X", description: "Provedor", parent: "ai" }),
        defineIntegration({ ...base, id: "drive", name: "Google Drive", description: "Arquivos", status: "in-development" }),
    ],
})

const item = (id: string, name: string, extra: Partial<IntegrationListItemDto> = {}): IntegrationListItemDto =>
    ({ id, name, description: `Serviço ${id}`, source: "library", health: { status: "ok" }, path: `/integracoes/${id}`, configured: true, ...extra }) as IntegrationListItemDto

const LIST = [item("auth", "Autenticação"), item("meta", "Meta", { source: "app", configured: false }), item("ai", "IA"), item("ai_x", "Provedor X", { parent: "ai" }), item("ai_y", "Provedor Y", { parent: "ai" })]

function renderList(props: { parentId?: string } = {}, targetProps?: (id: string) => Record<string, string>) {
    const api = { get: vi.fn(async () => ({ data: { success: true, data: LIST } })), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} clients={[]} api={api} slots={targetProps ? { targetProps } : undefined}>
                <IntegrationList {...props} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

const setUrl = (search: string) => window.history.replaceState(null, "", `/integracoes${search}`)

beforeEach(() => setUrl(""))
afterEach(() => setUrl(""))

describe("filtros da lista de integrações (tela)", () => {
    it("mostra o cartão de filtros com o contador e as quatro opções", async () => {
        renderList({}, (id) => ({ "data-guide": id }))
        await screen.findByText("Autenticação")
        expect(screen.getByText("Filtros")).toBeTruthy()
        // auth, meta, ia e a em desenvolvimento (as filhas ficam fora).
        expect(screen.getByText("4 REGISTROS")).toBeTruthy()
        for (const label of ["Origem", "Situação", "Configuração"]) expect(screen.getByRole("combobox", { name: label })).toBeTruthy()
        expect(screen.getByRole("searchbox")).toBeTruthy()
        expect(document.querySelector('[data-guide="integrations.filters"]')).toBeTruthy()
    })

    it("filtros vindos da URL recortam a lista e o contador", async () => {
        setUrl("?origem=app")
        renderList()
        await screen.findByText("Meta")
        expect(screen.queryByText("Autenticação")).toBeNull()
        expect(screen.queryByText("Google Drive")).toBeNull()
        expect(screen.getByText("1 REGISTRO")).toBeTruthy()
    })

    it("a busca (com debounce) vai para a URL e filtra; Limpar zera tudo, inclusive o texto", async () => {
        setUrl("?config=configurada")
        renderList()
        await screen.findByText("Autenticação")
        const search = screen.getByRole("searchbox") as HTMLInputElement
        fireEvent.change(search, { target: { value: "autenticacao" } })
        await waitFor(() => expect(window.location.search).toContain("busca=autenticacao"), { timeout: 2000 })
        await waitFor(() => expect(screen.queryByText("IA")).toBeNull())
        expect(screen.getByText("Autenticação")).toBeTruthy()

        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" })))
        expect(window.location.search).toBe("")
        expect(search.value).toBe("")
        expect(await screen.findByText("IA")).toBeTruthy()
        expect(screen.getByText("Google Drive")).toBeTruthy()
    })

    it("sem resultado: estado vazio com 'Limpar filtros'", async () => {
        setUrl("?busca=zzzzqqq")
        renderList()
        expect(await screen.findByText("Nenhuma integração encontrada com esses filtros")).toBeTruthy()
        const clear = screen.getAllByRole("button", { name: "Limpar filtros" })
        await act(async () => fireEvent.click(clear[clear.length - 1]!))
        expect(await screen.findByText("Autenticação")).toBeTruthy()
    })

    it("lista das filhas (parentId): sem filtros, mesmo com filtro na URL", async () => {
        setUrl("?busca=zzzzqqq")
        renderList({ parentId: "ai" })
        expect(await screen.findByText("Provedor X")).toBeTruthy()
        expect(screen.getByText("Provedor Y")).toBeTruthy()
        expect(screen.queryByText("Filtros")).toBeNull()
    })
})
