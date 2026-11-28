/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { AuthMethodsCard } from "../../../src/integrations/auth/react"
import { ExaUsageCard } from "../../../src/integrations/exa/react"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))

/** Cards dos módulos Autenticação e Exa.ai: o estado da tela de entrada e os usos, com o destaque do app (`targetProps`). */

const api = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
const withProvider = (node: ReactNode) => (
    <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api} slots={{ targetProps: (id) => ({ "data-guide": id }) }}>
        {node}
    </IntegrationsProvider>
)
const detail = (publicValues: Record<string, unknown>, clientSecret = true) => ({ publicValues, secrets: { clientSecret: { configured: clientSecret, source: "db", unreadable: false } } }) as never
const draft = (publicValues: Record<string, unknown> = {}) => ({ swaggerUrl: "", publicValues, secrets: {} }) as never

describe("AuthMethodsCard", () => {
    it("Google configurado e ligado: os dois métodos ativos; marca o destaque do app", () => {
        const { container } = render(withProvider(<AuthMethodsCard data={detail({ clientId: "x.apps.googleusercontent.com" })} draft={draft()} />))
        expect(screen.getAllByText("Ativo")).toHaveLength(2)
        expect(container.querySelector('[data-guide="auth.provedores"]')).toBeTruthy()
    })

    it("sem credenciais o Google fica 'Não configurado' e e-mail e senha não desligam", () => {
        render(withProvider(<AuthMethodsCard data={detail({ clientId: "" }, false)} draft={draft({ emailPasswordEnabled: false })} />))
        expect(screen.getByText("Não configurado")).toBeTruthy()
        expect(screen.getByText("Ativo")).toBeTruthy()
    })

    it("Google desligado no rascunho aparece 'Desligado'", () => {
        render(withProvider(<AuthMethodsCard data={detail({ clientId: "x" })} draft={draft({ googleEnabled: false })} />))
        expect(screen.getByText("Desligado")).toBeTruthy()
    })
})

describe("ExaUsageCard", () => {
    it("lista os usos informados pelo app com o atalho; sem usos, nada", () => {
        const { container } = render(withProvider(<ExaUsageCard usages={[{ label: "Agente", description: "Busca empresas", href: "/ia/agente" }]} />))
        expect(screen.getByText("Agente")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Abrir a configuração" }).getAttribute("href")).toBe("/ia/agente")
        expect(container.querySelector('[data-guide="exa.onde-usado"]')).toBeTruthy()
        const empty = render(withProvider(<ExaUsageCard usages={[]} />))
        expect(empty.container.textContent).toBe("")
    })
})
