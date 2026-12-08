/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { createIntegrationRegistry } from "../../../src/core/registry"
import type { IntegrationDetailDto } from "../../../src/core/dto"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { aiCostIntegrations, aiIntegrationList } from "../../../src/integrations/ia"

/**
 * OPE-263: editor de uma integração hospedada como aba (`HostedIntegrationPanel`): campo com o valor salvo, salvar só a
 * integração da aba, "Testar conexão" dela, os logs do título apontando para ela enquanto a aba está aberta, skeleton
 * e erro com "Tentar novamente".
 */

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../../../src/react/central/detail/ExplorerPane", () => ({
    ExplorerPane: ({ id, swaggerUrl, onBack }: { id: string; swaggerUrl: string; onBack: () => void }) => (
        <div>
            <p>
                explorador de {id} em {swaggerUrl}
            </p>
            <button type="button" onClick={onBack}>
                voltar do explorador
            </button>
        </div>
    ),
}))
vi.mock("../../../src/react/central/IntegrationTestDialog", () => ({
    IntegrationTestDialog: ({ integrationId }: { integrationId: string | null }) => (integrationId ? <p>teste de {integrationId}</p> : null),
}))

import { HostedIntegrationPanel } from "../../../src/react/central/detail/HostedIntegrationPanel"
import { IntegrationDebugTargetProvider } from "../../../src/react/central/detail/debug-toggle-context"

const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations({ inProvidersHub: true })] })

const detail = (baseUrl: string, swaggerUrl: string | null = null): IntegrationDetailDto =>
    ({
        id: "fx_ptax",
        definition: registry.require("fx_ptax"),
        publicValues: { baseUrl },
        secrets: {},
        encryptionKeyConfigured: true,
        health: { status: "ok" },
        swaggerUrl,
        testable: true,
        capabilities: { edit: true, explore: true, test: true, logs: true, run: true, reveal: true },
    }) as unknown as IntegrationDetailDto

function wrap(children: ReactNode, api: Partial<IntegrationsHttpClient>) {
    const http = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn(), ...api } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http}>
                {children}
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    vi.clearAllMocks()
})

describe("HostedIntegrationPanel", () => {
    it("mostra o campo salvo e salva só a integração da aba", async () => {
        const patch = vi.fn(async () => ({ data: { data: detail("https://novo.example/odata") } }))
        wrap(<HostedIntegrationPanel id="fx_ptax" />, { get: vi.fn(async () => ({ data: { data: detail("https://olinda.example/odata") } })) as never, patch: patch as never })
        const input = (await screen.findByDisplayValue("https://olinda.example/odata")) as HTMLInputElement
        expect(screen.getByText("Cotação do dólar (PTAX)")).toBeTruthy()
        // Sem configuração salva (sem `updatedAt`), a linha do resumo continua lá, como no skeleton.
        expect(screen.getByText("Usando os valores padrão")).toBeTruthy()
        fireEvent.change(input, { target: { value: "https://novo.example/odata" } })
        fireEvent.click(screen.getByRole("button", { name: /Salvar/ }))
        await waitFor(() => expect(patch).toHaveBeenCalledTimes(1))
        expect(patch).toHaveBeenCalledWith("/integrations/fx_ptax", { publicValues: { baseUrl: "https://novo.example/odata" } })
    })

    it("Testar conexão abre o teste da integração da aba", async () => {
        wrap(<HostedIntegrationPanel id="fx_ptax" />, { get: vi.fn(async () => ({ data: { data: detail("https://olinda.example/odata") } })) as never })
        fireEvent.click(await screen.findByRole("button", { name: /Testar conexão/ }))
        expect(screen.getByText("teste de fx_ptax")).toBeTruthy()
    })

    it("aponta os logs do título para a integração da aba e devolve ao desmontar", async () => {
        const setTarget = vi.fn()
        const view = wrap(
            <IntegrationDebugTargetProvider value={setTarget}>
                <HostedIntegrationPanel id="fx_ptax" />
            </IntegrationDebugTargetProvider>,
            { get: vi.fn(async () => ({ data: { data: detail("https://olinda.example/odata") } })) as never },
        )
        await waitFor(() => expect(setTarget).toHaveBeenCalledWith({ id: "fx_ptax", name: "Cotação do dólar (PTAX)", available: true }))
        view.unmount()
        expect(setTarget).toHaveBeenLastCalledWith(null)
    })

    it("avisa a página quando há alterações (troca de aba pede descarte)", async () => {
        const onDirtyChange = vi.fn()
        wrap(<HostedIntegrationPanel id="fx_ptax" onDirtyChange={onDirtyChange} />, { get: vi.fn(async () => ({ data: { data: detail("https://olinda.example/odata") } })) as never })
        fireEvent.change(await screen.findByDisplayValue("https://olinda.example/odata"), { target: { value: "https://x.example" } })
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true))
    })

    it("mantém a Documentação da API: a URL salva abre o explorador na aba e o voltar retorna ao formulário", async () => {
        wrap(<HostedIntegrationPanel id="fx_ptax" />, { get: vi.fn(async () => ({ data: { data: detail("https://olinda.example/odata", "https://olinda.example/openapi.json") } })) as never })
        expect(await screen.findByDisplayValue("https://olinda.example/openapi.json")).toBeTruthy()
        expect(screen.getByText("Documentação da API")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: /Explorar/ }))
        expect(await screen.findByText("explorador de fx_ptax em https://olinda.example/openapi.json")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: "voltar do explorador" }))
        expect(await screen.findByDisplayValue("https://olinda.example/odata")).toBeTruthy()
    })

    it("mostra o skeleton ao carregar (com as ações, a documentação e o rodapé) e o erro com Tentar novamente", async () => {
        const get = vi.fn().mockRejectedValueOnce(new Error("falhou")).mockResolvedValueOnce({ data: { data: detail("https://olinda.example/odata") } })
        wrap(<HostedIntegrationPanel id="fx_ptax" />, { get: get as never })
        const skeleton = screen.getByRole("status", { name: "Carregando integração" })
        expect(skeleton.querySelector('[data-slot="card-header-actions"]')).toBeTruthy()
        // Resumo, Documentação da API e campos públicos, como no painel carregado.
        expect(skeleton.querySelectorAll(".bg-card").length).toBe(3)
        expect(skeleton.querySelector(".border-t.pt-6")).toBeTruthy()
        fireEvent.click(await screen.findByRole("button", { name: /Tentar novamente/ }))
        expect(await screen.findByDisplayValue("https://olinda.example/odata")).toBeTruthy()
    })
})
