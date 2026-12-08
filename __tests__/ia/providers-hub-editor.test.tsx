/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider, notifyManager } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../src/core/registry"
import type { IntegrationDetailDto } from "../../src/core/dto"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiCostIntegrations, aiIntegrationList } from "../../src/integrations/ia"
import { aiClientAdapters } from "../../src/integrations/ia/react"

/**
 * OPE-263, página "Provedores de IA" montada no `IntegrationEditor` real com o painel hospedado real: o botão de logs do
 * título abre o console da integração da aba (coluna ao lado e janela), e uma gravação em andamento segura a troca de
 * aba até o PATCH responder (descartar não cancelaria o envio).
 */

const media = vi.hoisted(() => ({ narrow: false }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/provedores-ia", useSearchParams: () => new URLSearchParams() }))
vi.mock("../../src/react/hooks/useMediaQuery", () => ({ useMediaQuery: () => media.narrow }))
vi.mock("../../src/react/central/IntegrationDebugConsole", () => ({
    IntegrationDebugConsole: ({ integrationId, title }: { integrationId: string; title?: React.ReactNode }) => (
        <div>
            {title}
            <p>console de {integrationId}</p>
        </div>
    ),
}))

import { IntegrationEditor } from "../../src/react/central/detail/IntegrationEditor"

const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations({ inProvidersHub: true })] })
const FULL = { edit: true, explore: true, test: true, logs: true, run: true, reveal: true }

const detail = (id: string, publicValues: Record<string, string> = {}): IntegrationDetailDto =>
    ({ id, definition: registry.require(id), publicValues, secrets: {}, encryptionKeyConfigured: true, health: { status: "ok" }, swaggerUrl: null, testable: true, capabilities: FULL }) as unknown as IntegrationDetailDto

const details: Record<string, IntegrationDetailDto> = {
    fx_ptax: detail("fx_ptax", { baseUrl: "https://olinda.example/odata" }),
    models_dev: detail("models_dev", { apiUrl: "https://models.example/api.json" }),
}

function open(patch: IntegrationsHttpClient["patch"] = vi.fn() as never) {
    const http = {
        get: vi.fn(async (url: string) => {
            if (url === "/integrations") return { data: { data: [] } }
            return { data: { data: details[url.replace("/integrations/", "")] } }
        }),
        post: vi.fn(),
        patch,
        put: vi.fn(),
        delete: vi.fn(),
    } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http} clients={aiClientAdapters()}>
                <IntegrationEditor id="ai_providers" data={detail("ai_providers")} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    vi.clearAllMocks()
    media.narrow = false
    notifyManager.setScheduler((callback: () => void) => setTimeout(callback, 0))
})

/** Segura as notificações do TanStack Query (o `isPending` da mutação não chega à tela) até `release`. */
function holdQueryNotifications() {
    const held: Array<() => void> = []
    notifyManager.setScheduler((callback: () => void) => void held.push(callback))
    return () => {
        notifyManager.setScheduler((callback: () => void) => setTimeout(callback, 0))
        for (const callback of held.splice(0)) callback()
    }
}

describe("logs do título nas abas de custo", () => {
    it.each([
        ["cotacao-dolar", "fx_ptax", "https://olinda.example/odata", "Cotação do dólar (PTAX)", false],
        ["precos-modelos", "models_dev", "https://models.example/api.json", "Preços de modelos (models.dev)", false],
        ["cotacao-dolar", "fx_ptax", "https://olinda.example/odata", "Cotação do dólar (PTAX)", true],
        ["precos-modelos", "models_dev", "https://models.example/api.json", "Preços de modelos (models.dev)", true],
    ])("?aba=%s abre o console de %s (janela: %s)", async (tab, id, value, name, narrow) => {
        media.narrow = narrow as boolean
        window.history.replaceState(null, "", `/integracoes/provedores-ia?aba=${tab}`)
        open()
        await screen.findByDisplayValue(value as string)
        await waitFor(() => expect(screen.getByRole("button", { name: "Abrir logs de debug" })).toBeTruthy())
        fireEvent.click(screen.getByRole("button", { name: "Abrir logs de debug" }))
        expect(await screen.findByText(`console de ${id}`)).toBeTruthy()
        expect(screen.queryByText("console de ai_providers")).toBeNull()
        if (!narrow) expect(screen.getByText(`Logs · ${name}`)).toBeTruthy()
    })

    it("na aba Provedores, o botão abre os logs da própria página", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia")
        open()
        fireEvent.click(await screen.findByRole("button", { name: "Abrir logs de debug" }))
        expect(await screen.findByText("console de ai_providers")).toBeTruthy()
    })
})

describe("gravação em andamento na aba", () => {
    it("segura a troca de aba até o PATCH responder; depois troca sem pedir descarte", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        let respond: (value: unknown) => void = () => undefined
        const patch = vi.fn(() => new Promise((resolve) => (respond = resolve)))
        open(patch as never)
        fireEvent.change(await screen.findByDisplayValue("https://olinda.example/odata"), { target: { value: "https://nova.example/odata" } })
        fireEvent.click(screen.getByRole("button", { name: /Salvar/ }))
        await waitFor(() => expect(patch).toHaveBeenCalledTimes(1))

        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(toast.info).toHaveBeenCalledWith("Aguarde o salvamento terminar para trocar de aba.")
        expect(screen.queryByText("Descartar alterações?")).toBeNull()
        expect(window.location.search).toBe("?aba=cotacao-dolar")

        respond({ data: { data: detail("fx_ptax", { baseUrl: "https://nova.example/odata" }) } })
        await waitFor(() => expect(toast.success).toHaveBeenCalled())
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        await waitFor(() => expect(window.location.search).toBe(""))
        expect(screen.queryByText("Descartar alterações?")).toBeNull()
    })

    it("a seleção que chega antes da notificação da mutação também espera (PATCH sem resposta)", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        const patch = vi.fn(() => new Promise(() => undefined))
        open(patch as never)
        fireEvent.change(await screen.findByDisplayValue("https://olinda.example/odata"), { target: { value: "https://nova.example/odata" } })
        const release = holdQueryNotifications()
        fireEvent.submit(screen.getByRole("form", { name: "Cotação do dólar (PTAX)" }))
        // O botão Salvar ainda não mostra o envio: a mutação não notificou a tela.
        expect(screen.getByRole("button", { name: /Salvar/ }).hasAttribute("disabled")).toBe(false)
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(toast.info).toHaveBeenCalledWith("Aguarde o salvamento terminar para trocar de aba.")
        expect(screen.queryByText("Descartar alterações?")).toBeNull()
        expect(window.location.search).toBe("?aba=cotacao-dolar")
        release()
        await waitFor(() => expect(patch).toHaveBeenCalledTimes(1))
    })

    it("descarte aberto antes do envio é recusado ao confirmar com o PATCH sem resposta", async () => {
        window.history.replaceState(null, "", "/integracoes/provedores-ia?aba=cotacao-dolar")
        const patch = vi.fn(() => new Promise(() => undefined))
        open(patch as never)
        fireEvent.change(await screen.findByDisplayValue("https://olinda.example/odata"), { target: { value: "https://nova.example/odata" } })
        fireEvent.click(screen.getByRole("tab", { name: /Provedores/ }))
        expect(await screen.findByText("Descartar alterações?")).toBeTruthy()
        const release = holdQueryNotifications()
        fireEvent.submit(screen.getByRole("form", { name: "Cotação do dólar (PTAX)", hidden: true }))
        fireEvent.click(screen.getByRole("button", { name: "Descartar" }))
        expect(toast.info).toHaveBeenCalledWith("Aguarde o salvamento terminar para trocar de aba.")
        expect(window.location.search).toBe("?aba=cotacao-dolar")
        release()
        await waitFor(() => expect(patch).toHaveBeenCalledTimes(1))
        expect(screen.getByDisplayValue("https://nova.example/odata")).toBeTruthy()
    })
})
