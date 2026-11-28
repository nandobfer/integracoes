/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { PerfixRolesOverview, SignupSettingsCard } from "../../../src/integrations/perfix/react"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))

/** Cards do módulo Perfix: perfil padrão (estados, aviso e só leitura) e perfis por grupo com os textos do app. */

function setup(get: (url: string) => unknown) {
    const api = { get: vi.fn(async (url: string) => ({ data: { success: true, data: get(url) } })), patch: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrap = (node: ReactNode) => (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api} slots={{ targetProps: (id) => ({ "data-guide": id }) }}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
    return { api, wrap }
}

const role = (id: string, nome: string) => ({ id, nome, slug: id, cor: null, ativo: true, posicao: 1, acessoTotal: false, permissoes: 4, escopos: [] })

describe("SignupSettingsCard", () => {
    it("mostra o perfil salvo; com o motivo do app, avisa que o cadastro fica fechado", async () => {
        const { wrap } = setup(() => ({ defaultRoleId: "r1", version: 1, roleOptions: [{ id: "r1", nome: "Cliente" }], closedReason: "Publique os termos para abrir os cadastros." }))
        render(wrap(<SignupSettingsCard />))
        await waitFor(() => expect(screen.getByText("Publique os termos para abrir os cadastros.")).toBeTruthy())
        expect(screen.getByText("Cliente")).toBeTruthy()
        expect(screen.getByRole("button", { name: "Salvar" })).toBeTruthy()
    })

    it("só leitura: sem Salvar nem Desfazer", async () => {
        const { wrap } = setup(() => ({ defaultRoleId: null, version: 1, roleOptions: [], closedReason: null }))
        render(wrap(<SignupSettingsCard readOnly />))
        await waitFor(() => expect(screen.getByText(/novos cadastros .* ficam bloqueados/)).toBeTruthy())
        expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
    })

    it("erro ao carregar: Tentar novamente refaz a consulta", async () => {
        let fail = true
        const { api, wrap } = setup(() => {
            if (fail) throw new Error("x")
            return { defaultRoleId: null, version: 1, roleOptions: [], closedReason: null }
        })
        render(wrap(<SignupSettingsCard />))
        await waitFor(() => expect(screen.getByText("Não foi possível carregar o cadastro de novos usuários")).toBeTruthy())
        fail = false
        fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }))
        await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2))
    })
})

describe("PerfixRolesOverview", () => {
    it("perfis globais e do primeiro grupo, com os textos, o atalho e o destaque do app", async () => {
        const { wrap } = setup((url) => (url.includes("/empresas/g1/") ? [role("v", "Vendedor")] : []))
        const overview = { permissoes: 10, escopos: [], perfisGlobais: [role("a", "Administrador")], empresas: [{ id: "g1", nome: "Acme", slug: "acme" }] }
        const { container } = render(
            wrap(<PerfixRolesOverview overview={overview} texts={{ ...(await import("../../../src/integrations/perfix/react")).DEFAULT_PERFIX_TEXTS, groupsTitle: "Perfis por empresa", globalRolesHref: "/admin/perfis", groupRolesLink: (group) => ({ href: `/${group.slug}/perfis`, label: `Gerenciar os perfis de ${group.nome}` }) }} />),
        )
        expect(screen.getByText("Administrador")).toBeTruthy()
        expect(screen.getByText("Perfis por empresa")).toBeTruthy()
        await waitFor(() => expect(screen.getByText("Vendedor")).toBeTruthy())
        expect(screen.getByRole("link", { name: "Gerenciar os perfis de Acme" }).getAttribute("href")).toBe("/acme/perfis")
        expect(screen.getByRole("link", { name: "Gerenciar perfis" }).getAttribute("href")).toBe("/admin/perfis")
        expect(container.querySelector('[data-guide="perfix.perfis.empresa"]')).toBeTruthy()
    })

    it("sem grupos: estado vazio", () => {
        const { wrap } = setup(() => [])
        render(wrap(<PerfixRolesOverview overview={{ permissoes: 0, escopos: [], perfisGlobais: [], empresas: [] }} />))
        expect(screen.getByText("Nenhum grupo")).toBeTruthy()
        expect(screen.getByText("Nenhum perfil global")).toBeTruthy()
    })
})
