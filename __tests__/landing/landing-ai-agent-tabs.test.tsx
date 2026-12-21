/**
 * @vitest-environment happy-dom
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { createIntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiIntegrationList } from "../../src/integrations/ia"
import { LANDING_AI_AGENT_DEFAULTS, type LandingAiAgentSettings } from "../../src/integrations/landing/editor-contract"

/**
 * MON-4: abas dos agentes da landing no hub "Agentes" (`/integracoes/ia`). Clicar num provedor conectado o seleciona
 * (e limpa o que depende dele); a aba não tem `<form>` próprio (aninhado no do hub, o Chromium fazia o envio nativo e
 * recarregava a página sem gravar), então Salvar chama o PUT; falhas de validação e da API aparecem.
 */

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => nav, usePathname: () => "/integracoes/ia", useSearchParams: () => new URLSearchParams() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => null }))

const providers = [
    { id: "opencode", integrationId: "ai_opencode", name: "OpenCode", configured: true, connected: true },
    { id: "gemini", integrationId: "ai_gemini", name: "Gemini", configured: false, connected: false },
    { id: "command-code", integrationId: "ai_command_code", name: "Command Code", configured: true, connected: true },
]
vi.mock("../../src/integrations/ia/features/ai/hooks/useAi", async (original) => {
    const actual = await original<typeof import("../../src/integrations/ia/features/ai/hooks/useAi")>()
    return {
        ...actual,
        useAiProviderStatuses: () => ({ providers }),
        useAiModels: () => ({ data: [{ id: "modelo-a", name: "Modelo A", variants: [], group: "A" }], isLoading: false, isError: false, error: null }),
        useAiModelsByModality: () => ({ data: [{ id: "modelo-a", name: "Modelo A", variants: [], group: "A" }], isLoading: false, isError: false, error: null }),
        useAiAgents: () => ({ data: [], isError: false, error: null }),
    }
})

import { AiEditorForm as AiEditorFormBase } from "../../src/integrations/ia/features/ai/components/AiEditorForm"
import { landingAiAgentTabs } from "../../src/integrations/landing/react/agents"

const AiEditorForm = AiEditorFormBase as unknown as (props: Record<string, unknown>) => ReactNode
const registry = createIntegrationRegistry({ integrations: aiIntegrationList() })

const hubProps: Record<string, unknown> = {
    def: registry.require("ai"),
    data: {} as never,
    draft: {} as never,
    setDraft: vi.fn(),
    dirty: false,
    pending: false,
    onSave: vi.fn(),
    onUndo: vi.fn(),
    readOnly: false,
    capabilities: {} as never,
}

const dto = (settings: LandingAiAgentSettings) => ({ data: { success: true, data: { settings, isDefault: false, disponivel: false, motivo: "O Designer de bloco está desligado em Integrações › Agentes." } } })

function mount(initial: LandingAiAgentSettings = LANDING_AI_AGENT_DEFAULTS, put: IntegrationsHttpClient["put"] = vi.fn(async (_url: string, body: unknown) => dto(body as LandingAiAgentSettings)) as never) {
    const get = vi.fn(async (url: string) => {
        if (url === "/integrations/landing-agents/bloco") return dto(initial)
        throw new Error(url)
    })
    const http = { get, post: vi.fn(), patch: vi.fn(), put, delete: vi.fn() } as unknown as IntegrationsHttpClient
    const view = render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http}>
                <AiEditorForm {...hubProps} tabs={landingAiAgentTabs()} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
    return { ...view, put }
}

const radio = (name: string) => screen.getByRole("radio", { name: new RegExp(name) })
const saveButton = () => screen.getByRole("button", { name: "Salvar" })

beforeEach(() => {
    toast.success.mockReset()
    toast.error.mockReset()
    window.history.replaceState(null, "", "/integracoes/ia")
})

describe("abas dos agentes da landing no hub Agentes", () => {
    it("não renderiza formulário aninhado no do hub", async () => {
        const { container } = mount()
        await screen.findByText("Instruções extras")
        expect(container.querySelectorAll("form").length).toBe(1)
        expect(container.querySelectorAll("form form").length).toBe(0)
        expect(saveButton().getAttribute("type")).toBe("button")
    })

    it("clicar num provedor conectado o seleciona e libera o modelo", async () => {
        mount()
        await screen.findByText("Instruções extras")
        expect(radio("Command Code").getAttribute("aria-checked")).toBe("false")
        fireEvent.click(radio("Command Code"))
        await waitFor(() => expect(radio("Command Code").getAttribute("aria-checked")).toBe("true"))
        expect(screen.getByText("Escolha o modelo")).toBeTruthy()
        expect(saveButton().hasAttribute("disabled")).toBe(false)
    })

    it("trocar de provedor limpa modelo, variante e reservas; o salvo chega ao PUT", async () => {
        const { put } = mount({ ...LANDING_AI_AGENT_DEFAULTS, provider: "opencode", model: "modelo-a", variant: "high", fallbacks: [{ model: "modelo-a", variant: null }] })
        expect((await screen.findAllByText("Modelo A")).length).toBeGreaterThan(0)
        fireEvent.click(radio("Command Code"))
        await waitFor(() => expect(screen.getByText("Escolha o modelo")).toBeTruthy())
        expect(screen.queryByText("Modelo A")).toBeNull()
        fireEvent.click(saveButton())
        await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
        expect(put).toHaveBeenCalledWith("/integrations/landing-agents/bloco", expect.objectContaining({ provider: "command-code", model: null, variant: null, agent: null, fallbacks: [] }))
    })

    it("provedor não conectado fica desabilitado e o clique não muda nada", async () => {
        mount()
        await screen.findByText("Instruções extras")
        expect(radio("Gemini").hasAttribute("disabled")).toBe(true)
        fireEvent.click(radio("Gemini"))
        expect(radio("Gemini").getAttribute("aria-checked")).toBe("false")
        expect(saveButton().hasAttribute("disabled")).toBe(true)
    })

    it("Salvar envia o PUT com o que foi editado e a tela fica com o valor salvo", async () => {
        const { put } = mount()
        const textarea = await screen.findByLabelText("Instruções extras")
        fireEvent.change(textarea, { target: { value: "Tom próximo." } })
        fireEvent.click(saveButton())
        await waitFor(() => expect(put).toHaveBeenCalledWith("/integrations/landing-agents/bloco", expect.objectContaining({ instrucoes: "Tom próximo.", provider: null })))
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Designer de bloco: configuração salva"))
        await waitFor(() => expect(saveButton().hasAttribute("disabled")).toBe(true))
        expect((screen.getByLabelText("Instruções extras") as HTMLTextAreaElement).value).toBe("Tom próximo.")
    })

    it("falha da API mostra o erro e mantém o que foi digitado", async () => {
        const put = vi.fn(async () => {
            throw Object.assign(new Error("http"), { response: { status: 409, data: { success: false, error: "Command Code não está conectado" } } })
        })
        mount(LANDING_AI_AGENT_DEFAULTS, put as never)
        const textarea = await screen.findByLabelText("Instruções extras")
        fireEvent.change(textarea, { target: { value: "Tom próximo." } })
        fireEvent.click(saveButton())
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Command Code não está conectado"))
        expect((screen.getByLabelText("Instruções extras") as HTMLTextAreaElement).value).toBe("Tom próximo.")
        expect(saveButton().hasAttribute("disabled")).toBe(false)
    })

    it("ligado sem provedor e modelo não salva e mostra o motivo", async () => {
        const { put } = mount()
        await screen.findByText("Instruções extras")
        fireEvent.click(screen.getByLabelText("Ligado"))
        fireEvent.click(saveButton())
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Escolha o provedor e o modelo para ligar o agente"))
        expect(put).not.toHaveBeenCalled()
    })

    it("máximo de tokens fora do limite não salva e mostra a mensagem no campo", async () => {
        const { put } = mount()
        const input = await screen.findByLabelText("Máximo de tokens na resposta")
        fireEvent.change(input, { target: { value: "100" } })
        fireEvent.click(saveButton())
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Use entre 256 e 64000 tokens"))
        expect(within(input.parentElement!).getByText("Use entre 256 e 64000 tokens")).toBeTruthy()
        expect(input.getAttribute("aria-invalid")).toBe("true")
        expect(put).not.toHaveBeenCalled()
    })
})
