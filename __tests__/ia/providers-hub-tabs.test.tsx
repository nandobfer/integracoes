/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { createIntegrationRegistry, type IntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiCostIntegrations, aiIntegrationList } from "../../src/integrations/ia"

/**
 * OPE-263: "Provedores de IA" com as fontes de custo hospedadas ganha as abas Provedores (padrão), Cotação do dólar e
 * Preços de modelos; o card Provedores não lista as hospedadas; sem hospedadas (ex.: Zaturno), a página fica como antes,
 * sem barra de abas; trocar de aba com alterações pede descarte.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/provedores-ia", useSearchParams: () => new URLSearchParams() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => null }))
vi.mock("../../src/react/central/detail/HostedIntegrationPanel", () => ({
    HostedIntegrationPanel: ({ id, onDirtyChange, onPendingChange }: { id: string; onDirtyChange?: (dirty: boolean) => void; onPendingChange?: (pending: boolean) => void }) => (
        <div>
            <p>painel de {id}</p>
            <button type="button" onClick={() => onDirtyChange?.(true)}>
                editar {id}
            </button>
            <button type="button" onClick={() => onPendingChange?.(true)}>
                salvando {id}
            </button>
        </div>
    ),
}))

import { AiProvidersHubForm as HubBase } from "../../src/integrations/ia/features/ai/components/AiProvidersHubForm"

const AiProvidersHubForm = HubBase as unknown as (props: Record<string, unknown>) => ReactNode

const hosted = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations({ inProvidersHub: true })] })
const own = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations()] })

const item = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, description: `sobre ${id}`, source: "library", health: { status: "ok" }, path: `/integracoes/${id}`, configured: true, ...extra })
const list = [
    item("ai_providers", "Provedores de IA"),
    item("ai_gemini", "Gemini", { parent: "ai_providers" }),
    item("fx_ptax", "Cotação do dólar (PTAX)", { parent: "ai_providers", hostTab: "cotacao-dolar" }),
    item("models_dev", "Preços de modelos (models.dev)", { parent: "ai_providers", hostTab: "precos-modelos" }),
]

function wrap(registry: IntegrationRegistry) {
    const http = { get: vi.fn(async () => ({ data: { data: list } })), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http}>
                <AiProvidersHubForm def={registry.require("ai_providers")} data={{}} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    window.history.replaceState(null, "", "/integracoes/provedores-ia")
})

describe("Provedores de IA com as fontes de custo", () => {
    it("abre em Provedores, com as abas Cotação do dólar e Preços de modelos; o card não lista as hospedadas", async () => {
        wrap(hosted)
        expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Provedores", "Cotação do dólar", "Preços de modelos"])
        expect(await screen.findByText("Gemini")).toBeTruthy()
        expect(screen.queryByText("Cotação do dólar (PTAX)")).toBeNull()
        expect(screen.queryByText("Preços de modelos (models.dev)")).toBeNull()
    })

    it("?aba=cotacao-dolar abre o painel da PTAX; trocar de aba muda o painel", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        wrap(hosted)
        expect(await screen.findByText("painel de fx_ptax")).toBeTruthy()
        fireEvent.click(screen.getByRole("tab", { name: /Preços de modelos/ }))
        expect(await screen.findByText("painel de models_dev")).toBeTruthy()
        expect(window.location.search).toBe("?aba=precos-modelos")
    })

    it("com alterações na aba, trocar de aba pede descarte", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        wrap(hosted)
        fireEvent.click(await screen.findByRole("button", { name: "editar fx_ptax" }))
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(await screen.findByText("Descartar alterações?")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: "Descartar" }))
        await waitFor(() => expect(window.location.search).toBe(""))
    })

    it("com uma gravação em andamento, a troca de aba espera (sem oferecer descarte)", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        wrap(hosted)
        fireEvent.click(await screen.findByRole("button", { name: "editar fx_ptax" }))
        fireEvent.click(screen.getByRole("button", { name: "salvando fx_ptax" }))
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(toast.info).toHaveBeenCalledWith("Aguarde o salvamento terminar para trocar de aba.")
        expect(screen.queryByText("Descartar alterações?")).toBeNull()
        expect(window.location.search).toBe("?aba=cotacao-dolar")
        expect(screen.getByText("painel de fx_ptax")).toBeTruthy()
    })

    it("descarte já aberto é recusado se a gravação começou depois: a aba fica e nada é descartado", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        wrap(hosted)
        fireEvent.click(await screen.findByRole("button", { name: "editar fx_ptax" }))
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(await screen.findByText("Descartar alterações?")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: "salvando fx_ptax", hidden: true }))
        fireEvent.click(screen.getByRole("button", { name: "Descartar" }))
        expect(toast.info).toHaveBeenCalledWith("Aguarde o salvamento terminar para trocar de aba.")
        await waitFor(() => expect(screen.queryByText("Descartar alterações?")).toBeNull())
        expect(window.location.search).toBe("?aba=cotacao-dolar")
        expect(screen.getByText("painel de fx_ptax")).toBeTruthy()
    })

    it("sem integrações hospedadas, a página fica como antes, sem barra de abas", async () => {
        wrap(own)
        expect(await screen.findByText("Gemini")).toBeTruthy()
        expect(screen.queryByRole("tablist")).toBeNull()
    })
})
