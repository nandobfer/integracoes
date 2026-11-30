/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Bot, Tags } from "lucide-react"
import type { ReactNode } from "react"
import { createIntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiIntegrationList, customProviderDefinition } from "../../src/integrations/ia"

/**
 * OPE-230: hub "Agentes" sem a aba Provedores (a primeira aba de agente é a padrão), com o atalho para "Provedores de
 * IA" e `?aba=provedores` levando aos provedores (D2); provedor customizado excluído aparece como "Provedor removido"
 * nos seletores e a exclusão lista onde ele é usado (D4).
 */

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => nav, usePathname: () => "/integracoes/ia", useSearchParams: () => new URLSearchParams() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../../src/react/central/detail/DetailHeader", () => ({ DetailHeader: () => null }))

import { AiEditorForm as AiEditorFormBase } from "../../src/integrations/ia/features/ai/components/AiEditorForm"

const AiEditorForm = AiEditorFormBase as unknown as (props: Record<string, unknown>) => ReactNode
import { AiProviderTabs } from "../../src/integrations/ia/features/ai/components/AiProviderTabs"
import { CustomProviderCard } from "../../src/integrations/ia/features/ai/components/custom/CustomProviderCard"

const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), customProviderDefinition({ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1" })] })

function wrap(children: ReactNode, api: Partial<IntegrationsHttpClient> = {}) {
    const http = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn(), ...api } as unknown as IntegrationsHttpClient
    return render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} api={http}>
                {children}
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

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

const tabs = [
    { id: "agente-opex", label: "Opex", icon: Bot, component: () => <p>aba do agente opex</p> },
    { id: "catalogador", label: "Catalogador", icon: Tags, component: () => <p>aba do catalogador</p> },
]

beforeEach(() => {
    nav.replace.mockReset()
    window.history.replaceState(null, "", "/integracoes/ia")
})

describe("hub Agentes", () => {
    it("abre na primeira aba de agente, sem a aba Provedores, e com o atalho para Provedores de IA", () => {
        wrap(<AiEditorForm {...hubProps} tabs={tabs} />)
        expect(screen.getByText("aba do agente opex")).toBeTruthy()
        expect(screen.queryByRole("tab", { name: /Provedores/ })).toBeNull()
        const shortcut = screen.getByRole("link", { name: /Abrir Provedores de IA/ })
        expect(shortcut.getAttribute("href")).toBe("/integracoes/provedores-ia")
        expect(nav.replace).not.toHaveBeenCalled()
    })

    it("?aba=provedores (link antigo) leva à integração Provedores de IA", async () => {
        window.history.replaceState(null, "", "/integracoes/ia?aba=provedores")
        wrap(<AiEditorForm {...hubProps} tabs={tabs} />)
        await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/integracoes/provedores-ia"))
    })

    it("?aba=<agente> continua abrindo a aba do agente", () => {
        window.history.replaceState(null, "", "/integracoes/ia?aba=catalogador")
        wrap(<AiEditorForm {...hubProps} tabs={tabs} />)
        expect(screen.getByText("aba do catalogador")).toBeTruthy()
    })
})

describe("provedor customizado excluído (D4)", () => {
    const providers = [{ id: "gemini" as const, integrationId: "ai_gemini", name: "Gemini", configured: true, connected: true }]

    it("o valor salvo aparece como Provedor removido, desabilitado, com o aviso para trocar", () => {
        wrap(<AiProviderTabs id="p" providers={providers} allowed={["gemini"]} value="custom-groq" onChange={vi.fn()} />)
        const removed = screen.getByText("Provedor removido").closest("button")!
        expect(removed.hasAttribute("disabled")).toBe(true)
        expect(screen.getByRole("alert").textContent).toContain("O provedor salvo foi excluído")
    })

    it("provedor existente não mostra o aviso", () => {
        wrap(<AiProviderTabs id="p" providers={providers} allowed={["gemini"]} value="gemini" onChange={vi.fn()} />)
        expect(screen.queryByText("Provedor removido")).toBeNull()
        expect(screen.queryByRole("alert")).toBeNull()
    })

    it("a confirmação da exclusão lista onde o provedor é usado e permite excluir", async () => {
        const dto = { slug: "groq", providerId: "custom-groq", integrationId: "ai_custom_groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [], createdAt: "", updatedAt: "" }
        const get = vi.fn(async (url: string) => {
            if (url === "/ai/custom-providers") return { data: { success: true, data: [dto] } }
            if (url === "/ai/custom-providers/groq/usages") return { data: { success: true, data: [{ label: "Catalogador › Resumos de tarefas", href: "/integracoes/ia?aba=catalogador" }, { label: "Agente rotineiro “Diário” (reserva)", href: null }] } }
            throw new Error(url)
        })
        const del = vi.fn(async () => ({ data: { success: true, data: { slug: "groq" } } }))
        wrap(<CustomProviderCard providerId="custom-groq" />, { get: get as never, delete: del as never })
        fireEvent.click(await screen.findByRole("button", { name: /Excluir/ }))
        expect(await screen.findByText("Em uso em 2 lugar(es):")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Catalogador › Resumos de tarefas" }).getAttribute("href")).toBe("/integracoes/ia?aba=catalogador")
        expect(screen.getByText("Agente rotineiro “Diário” (reserva)")).toBeTruthy()
        fireEvent.click(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!)
        await waitFor(() => expect(del).toHaveBeenCalledWith("/ai/custom-providers/groq"))
        await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/integracoes/provedores-ia"))
    })

    it("sem conseguir conferir os usos, a confirmação fica bloqueada até Tentar novamente dar certo", async () => {
        const dto = { slug: "groq", providerId: "custom-groq", integrationId: "ai_custom_groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1", manualModels: [], createdAt: "", updatedAt: "" }
        let usagesFail = true
        const get = vi.fn(async (url: string) => {
            if (url === "/ai/custom-providers") return { data: { success: true, data: [dto] } }
            if (url === "/ai/custom-providers/groq/usages") {
                if (usagesFail) throw new Error("falhou")
                return { data: { success: true, data: [] } }
            }
            throw new Error(url)
        })
        const del = vi.fn(async () => ({ data: { success: true, data: { slug: "groq" } } }))
        wrap(<CustomProviderCard providerId="custom-groq" />, { get: get as never, delete: del as never })
        fireEvent.click(await screen.findByRole("button", { name: /Excluir/ }))
        expect(await screen.findByText(/Não foi possível conferir onde o provedor é usado/)).toBeTruthy()
        const confirm = screen.getAllByRole("button", { name: "Excluir" }).at(-1)!
        expect(confirm.hasAttribute("disabled")).toBe(true)
        fireEvent.click(confirm)
        expect(del).not.toHaveBeenCalled()
        usagesFail = false
        fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }))
        expect(await screen.findByText("Nenhuma feature ou agente usa este provedor.")).toBeTruthy()
        expect(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!.hasAttribute("disabled")).toBe(false)
    })
})
