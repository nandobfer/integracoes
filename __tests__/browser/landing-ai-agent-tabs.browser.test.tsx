import "./tailwind.css"

import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiIntegrationList } from "../../src/integrations/ia"
import { LANDING_AI_AGENT_DEFAULTS, type LandingAiAgentSettings } from "../../src/integrations/landing/editor-contract"

/**
 * MON-4 no Chromium real: a aba do agente da landing fica dentro do `<form>` do hub "Agentes". Com um `<form>` próprio
 * aninhado, o `submit` do Salvar não chegava à raiz do React, o navegador fazia o envio nativo (GET com
 * `?instrucoes=`) e nada era gravado. Aqui o Salvar não dispara `submit` nenhum e chama o PUT; o Enter num campo cai no
 * formulário do hub, que o cancela.
 */

// Módulos do registro leem `process.env` (Node); no navegador basta um `env` vazio.
vi.hoisted(() => Object.assign(globalThis, { process: { env: {} } }))
vi.mock("next/navigation.js", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/ia", useSearchParams: () => new URLSearchParams() }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/integracoes/ia", useSearchParams: () => new URLSearchParams() }))
vi.mock("next/link.js", () => {
    const Link = ({ href, children, ...props }: { href: string; children?: ReactNode }) => (
        <a href={href} {...props}>
            {children}
        </a>
    )
    return Object.assign(Link, { default: Link })
})
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => null }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../../src/integrations/ia/features/ai/hooks/useAi", async (original) => {
    const actual = await original<typeof import("../../src/integrations/ia/features/ai/hooks/useAi")>()
    return {
        ...actual,
        useAiProviderStatuses: () => ({ providers: [{ id: "command-code", integrationId: "ai_command_code", name: "Command Code", configured: true, connected: true }] }),
        useAiModels: () => ({ data: [], isLoading: false, isError: false, error: null }),
        useAiModelsByModality: () => ({ data: [], isLoading: false, isError: false, error: null }),
        useAiAgents: () => ({ data: [], isError: false, error: null }),
    }
})

import { AiEditorForm as AiEditorFormBase } from "../../src/integrations/ia/features/ai/components/AiEditorForm"
import { landingAiAgentTabs } from "../../src/integrations/landing/react/agents"

const AiEditorForm = AiEditorFormBase as unknown as (props: Record<string, unknown>) => ReactNode
const registry = createIntegrationRegistry({ integrations: aiIntegrationList() })

/** Formulário de cada `submit` que o navegador disparou. O envio nativo é cancelado para o iframe do teste não navegar. */
const submits: HTMLFormElement[] = []
function watchSubmits(event: Event) {
    const form = event.target as HTMLFormElement
    form.addEventListener("submit", (own) => own.preventDefault(), { once: true })
    submits.push(form)
}

beforeEach(() => {
    submits.length = 0
    window.addEventListener("submit", watchSubmits, true)
})
afterEach(() => {
    window.removeEventListener("submit", watchSubmits, true)
    cleanup()
})

function mount(hubDirty = false) {
    const put = vi.fn(async (_url: string, body: unknown) => ({ data: { success: true, data: { settings: body as LandingAiAgentSettings, isDefault: false, disponivel: false, motivo: null } } }))
    const get = vi.fn(async () => ({ data: { success: true, data: { settings: LANDING_AI_AGENT_DEFAULTS, isDefault: true, disponivel: false, motivo: "Desligado" } } }))
    const http = { get, post: vi.fn(), patch: vi.fn(), put, delete: vi.fn() } as unknown as IntegrationsHttpClient
    const hub = { def: registry.require("ai"), data: {}, draft: {}, setDraft: vi.fn(), dirty: hubDirty, pending: false, onSave: vi.fn(async () => true), onUndo: vi.fn(), readOnly: false, capabilities: {} }
    const view = render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http}>
                <AiEditorForm {...hub} tabs={landingAiAgentTabs()} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
    return { ...view, put, onSave: hub.onSave }
}

describe("aba do agente da landing no hub Agentes (Chromium, MON-4)", () => {
    it("Salvar grava pelo PUT sem disparar envio nativo de formulário", async () => {
        const { put, container } = mount()
        const textarea = await screen.findByLabelText("Instruções extras")
        expect(container.querySelectorAll("form form").length).toBe(0)
        fireEvent.change(textarea, { target: { value: "Tom próximo." } })
        screen.getByRole("radio", { name: /Command Code/ }).click()
        await waitFor(() => expect(screen.getByRole("radio", { name: /Command Code/ }).getAttribute("aria-checked")).toBe("true"))
        screen.getByRole("button", { name: "Salvar" }).click()
        await waitFor(() => expect(put).toHaveBeenCalledWith("/integrations/landing-agents/bloco", expect.objectContaining({ instrucoes: "Tom próximo.", provider: "command-code" })))
        expect(submits).toHaveLength(0)
        expect(window.location.search).not.toContain("instrucoes")
    })

    it("envio a partir de um campo da aba cai no formulário do hub, tratado pelo React, sem gravar a aba", async () => {
        const { put, container, onSave } = mount(true)
        const input = (await screen.findByLabelText("Máximo de tokens na resposta")) as HTMLInputElement
        expect(input.form).toBe(container.querySelector("form"))
        input.form!.requestSubmit()
        expect(submits).toEqual([container.querySelector("form")])
        // O onSubmit do hub (React) rodou: o evento chegou à raiz do React.
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
        expect(put).not.toHaveBeenCalled()
    })
})
