/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { engramindIntegration } from "../../../src/integrations/engramind"
import { EngramindMemoriesTab, EngramindStatusPanel } from "../../../src/integrations/engramind/react"

const nav = vi.hoisted(() => ({ pathname: "/admin/integracoes/engramind/memorias" }))

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }))
vi.mock("@engramind/client/react", () => ({
    createHttpDataSource: () => ({}),
    EngramindProvider: ({ children, channelLabels }: { children: ReactNode; channelLabels: Map<string, { title: string }> }) => <div data-testid="universe">{[...channelLabels.values()].map((label) => label.title).join(", ")}{children}</div>,
    EngramindNetwork: () => <div>rede</div>,
    ChannelDetail: ({ slug }: { slug: string }) => <div>{`canal ${slug}`}</div>,
}))

/** Abas do módulo Engramind: Memórias (estados, nomes legíveis, canal pela URL) e Rede de memórias (só leitura). */

const OPTIONS = { app: "meu-app", appName: "Meu App" }

function setup(get: (url: string) => unknown) {
    const api = { get: vi.fn(async (url: string) => ({ data: { success: true, data: get(url) } })), patch: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const registry = createIntegrationRegistry({ basePath: "/admin/integracoes", integrations: [engramindIntegration()] })
    const wrap = (node: ReactNode) => (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={registry} api={api} slots={{ targetProps: (id) => ({ "data-guide": id }) }}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
    return { api, wrap }
}

const forbidden = () => Object.assign(new Error("x"), { response: { data: { code: "ENGRAMIND_MEMORIES_FORBIDDEN", error: "Sem acesso à rede." } } })

beforeEach(() => {
    nav.pathname = "/admin/integracoes/engramind/memorias"
})

describe("EngramindMemoriesTab", () => {
    it("não configurado: o aviso com o atalho para a aba Geral, sem consultar", () => {
        const { api, wrap } = setup(() => ({}))
        render(wrap(<EngramindMemoriesTab configured={false} options={OPTIONS} />))
        expect(screen.getByText("Rede de memórias não configurada")).toBeTruthy()
        expect(screen.getByText("Abrir a aba Geral").getAttribute("href")).toBe("/admin/integracoes/engramind/geral")
        expect(api.get).not.toHaveBeenCalled()
    })

    it("com canais: nomes legíveis, nunca o slug; e o destaque do guia", async () => {
        const { wrap } = setup(() => ({ "meu-app/empresas/1": { title: "Acme", hint: "Empresa" } }))
        const { container } = render(wrap(<EngramindMemoriesTab configured options={OPTIONS} />))
        await waitFor(() => expect(screen.getByTestId("universe").textContent).toContain("Acme"))
        expect(screen.getByText("rede")).toBeTruthy()
        expect(container.querySelector('[data-guide="engramind.memorias"]')).toBeTruthy()
    })

    it("canal aberto pelo caminho da URL", async () => {
        nav.pathname = "/admin/integracoes/engramind/memorias/canais/meu-app%2Fempresas%2F1"
        const { wrap } = setup(() => ({ "meu-app/empresas/1": { title: "Acme", hint: "Empresa" } }))
        render(wrap(<EngramindMemoriesTab configured options={OPTIONS} />))
        await waitFor(() => expect(screen.getByText("canal meu-app/empresas/1")).toBeTruthy())
    })

    it("sem canais: estado vazio", async () => {
        const { wrap } = setup(() => ({}))
        render(wrap(<EngramindMemoriesTab configured options={OPTIONS} />))
        await waitFor(() => expect(screen.getByText("Nenhum canal de memórias ainda")).toBeTruthy())
    })

    it("perfil sem acesso: o motivo, nunca uma lista parcial", async () => {
        const { wrap } = setup(() => {
            throw forbidden()
        })
        render(wrap(<EngramindMemoriesTab configured options={OPTIONS} />))
        await waitFor(() => expect(screen.getByText("Memórias indisponíveis para o seu perfil")).toBeTruthy())
        expect(screen.queryByTestId("universe")).toBeNull()
    })

    it("erro: Tentar novamente refaz a consulta", async () => {
        let fail = true
        const { api, wrap } = setup(() => {
            if (fail) throw new Error("x")
            return {}
        })
        render(wrap(<EngramindMemoriesTab configured options={OPTIONS} />))
        await waitFor(() => expect(screen.getByText("Não foi possível carregar a rede de memórias")).toBeTruthy())
        fail = false
        fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }))
        await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2))
    })
})

describe("EngramindStatusPanel", () => {
    const state = {
        configured: true,
        webhookUrl: "https://app.example/api/engramind/webhook",
        bootstrap: { ok: true, ranAt: "2026-11-28T10:00:00.000Z", steps: [{ id: "whoami", label: "Validar o token do app", status: "ok", message: "", at: "2026-11-28T10:00:00.000Z" }] },
        agentTokenConfigured: true,
        webhookSecretConfigured: true,
        memoryContext: { unavailable: false, since: null, lastOkAt: null, reason: null },
        pending: { total: 1, lastRunAt: null, failures: [{ id: "p1", channel: "c", op: "upsert", error: null, failed: true, attempts: 3 }] },
    }

    it("com edição: repetir, entregar e descartar; com os textos do app", async () => {
        const { wrap } = setup(() => state)
        render(wrap(<EngramindStatusPanel readOnly={false} options={{ ...OPTIONS, primaryAgentTokenLabel: "Token do Agente X" }} />))
        await waitFor(() => expect(screen.getByRole("button", { name: "Repetir configuração automática" })).toBeTruthy())
        expect(screen.getByText("Token do Agente X")).toBeTruthy()
        expect(screen.getByRole("button", { name: "Entregar agora" })).toBeTruthy()
        expect(screen.getByRole("button", { name: "Descartar pendência" })).toBeTruthy()
    })

    it("só leitura: nenhuma ação", async () => {
        const { wrap } = setup(() => state)
        render(wrap(<EngramindStatusPanel readOnly options={OPTIONS} />))
        await waitFor(() => expect(screen.getByText("Validar o token do app")).toBeTruthy())
        expect(screen.queryByRole("button", { name: /configuração automática|Entregar agora|Descartar pendência/ })).toBeNull()
    })
})
