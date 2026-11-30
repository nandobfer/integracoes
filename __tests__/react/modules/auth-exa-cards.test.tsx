/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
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

const switchOf = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement

describe("AuthMethodsCard", () => {
    it("Google configurado e ligado: dois interruptores ligados, sem badge; marca o destaque do app", () => {
        const { container } = render(withProvider(<AuthMethodsCard data={detail({ clientId: "x.apps.googleusercontent.com" })} draft={draft()} setDraft={vi.fn()} />))
        expect(switchOf("E-mail e senha").checked).toBe(true)
        expect(switchOf("Google").checked).toBe(true)
        expect(screen.queryByText("Ativo")).toBeNull()
        expect(screen.queryByText("Inativo")).toBeNull()
        expect(container.querySelector('[data-guide="auth.provedores"]')).toBeTruthy()
    })

    it("sem credenciais: e-mail e senha travado ligado, com o motivo, e a dica de configurar o Google", () => {
        const onOpenGoogle = vi.fn()
        render(withProvider(<AuthMethodsCard data={detail({ clientId: "" }, false)} draft={draft({ emailPasswordEnabled: false })} setDraft={vi.fn()} onOpenGoogle={onOpenGoogle} />))
        const email = switchOf("E-mail e senha")
        expect(email.checked).toBe(true)
        expect(email.disabled).toBe(true)
        expect(email.getAttribute("aria-describedby")).toBe("auth-provider-email-hint")
        fireEvent.click(screen.getByRole("button", { name: "Configure na aba Google" }))
        expect(onOpenGoogle).toHaveBeenCalledTimes(1)
    })

    it("alternar o interruptor grava no rascunho", () => {
        let current = draft()
        const setDraft = vi.fn((update: (prev: never) => never) => {
            current = update(current)
        })
        render(withProvider(<AuthMethodsCard data={detail({ clientId: "x" })} draft={current} setDraft={setDraft as never} />))
        fireEvent.click(switchOf("Google"))
        expect((current as { publicValues: Record<string, unknown> }).publicValues.googleEnabled).toBe(false)
        fireEvent.click(switchOf("E-mail e senha"))
        expect((current as { publicValues: Record<string, unknown> }).publicValues.emailPasswordEnabled).toBe(false)
    })

    it("sem permissão de editar, os interruptores ficam desabilitados", () => {
        render(withProvider(<AuthMethodsCard data={detail({ clientId: "x" })} draft={draft()} setDraft={vi.fn()} readOnly />))
        expect(switchOf("Google").disabled).toBe(true)
        expect(switchOf("E-mail e senha").disabled).toBe(true)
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
