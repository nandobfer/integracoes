/**
 * @vitest-environment happy-dom
 */
import { useState, type ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../helpers/framer-motion"
import { createIntegrationRegistry } from "../../src/core/registry"
import type { IntegrationDetailDto } from "../../src/core/dto"
import { draftFrom, type Draft } from "../../src/react/central/detail/draft"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { authIntegration } from "../../src/integrations/auth"
import { smtpIntegration } from "../../src/integrations/smtp"
import { AuthEditorForm } from "../../src/integrations/auth/react"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))

/** Editor da Autenticação em abas: Geral (interruptores e sessão), Google e Esqueci minha senha. */

const def = authIntegration()
const smtp = { configured: true }
const emails = { inviteConfigured: true, signupEmailConfigured: true, brand: { appName: "Acme", primaryColor: "#603e4b", logoUrl: null as string | null } }
const api = {
    get: vi.fn(async (url: string) => ({ data: { success: true, data: url.includes("auth/emails/status") ? { smtpConfigured: smtp.configured, ...emails } : smtp } })),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
} as unknown as IntegrationsHttpClient

const detail = (publicValues: Record<string, unknown> = {}, secretConfigured = true): IntegrationDetailDto => ({
    id: "auth",
    name: def.name,
    description: def.description,
    definition: def,
    publicValues: { emailPasswordEnabled: true, googleEnabled: true, clientId: "1.apps.googleusercontent.com", sessionMaxAgeDays: 7300, sessionUpdateAgeDays: 30, ...publicValues } as IntegrationDetailDto["publicValues"],
    secrets: { clientSecret: { configured: secretConfigured, source: "db", unreadable: false } },
    encryptionKeyConfigured: true,
    stored: true,
    health: { status: "unknown" } as IntegrationDetailDto["health"],
    swaggerUrl: null,
    explorerAuth: null,
})

const CAPABILITIES = { edit: true, explore: false, test: true, logs: true, run: true, reveal: true }

function Harness({ data, onSave = vi.fn(async () => true), readOnly = false }: { data: IntegrationDetailDto; onSave?: () => Promise<boolean>; readOnly?: boolean }) {
    const [draft, setDraft] = useState<Draft>(() => draftFrom(data))
    const dirty = JSON.stringify(draft) !== JSON.stringify(draftFrom(data))
    return <AuthEditorForm def={def} data={data} draft={draft} setDraft={setDraft} dirty={dirty} pending={false} onSave={onSave} onUndo={() => setDraft(draftFrom(data))} readOnly={readOnly} capabilities={CAPABILITIES} />
}

function renderEditor(data = detail(), props: { onSave?: () => Promise<boolean>; readOnly?: boolean } = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const registry = createIntegrationRegistry({ basePath: "/admin/integracoes", integrations: [def, smtpIntegration()] })
    return render(
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={registry} api={api} slots={{ targetProps: (id) => ({ "data-guide": id }) }}>
                <Harness data={data} {...props} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
}

const tab = (name: string) => screen.getByRole("tab", { name })
const switchOf = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement

beforeEach(() => {
    vi.clearAllMocks()
    smtp.configured = true
    emails.inviteConfigured = true
    emails.signupEmailConfigured = true
    window.history.replaceState(null, "", "/admin/integracoes/auth")
})

describe("AuthEditorForm", () => {
    it("cinco abas; a Geral mostra só os provedores (interruptores, sem badge) e a sessão", () => {
        const { container } = renderEditor()
        expect(screen.getAllByRole("tab").map((item) => item.textContent)).toEqual(["Geral", "Google", "Esqueci minha senha", "Convite por e-mail", "Confirmação de cadastro"])
        expect(switchOf("E-mail e senha").checked).toBe(true)
        expect(switchOf("Google").checked).toBe(true)
        expect(screen.queryByText("Ativo")).toBeNull()
        expect(screen.getByText("Sessão")).toBeTruthy()
        expect(screen.getByLabelText(/Duração da sessão/)).toBeTruthy()
        expect(screen.queryByLabelText(/Client ID/)).toBeNull()
        expect(container.querySelector('[data-guide="auth.sessao"]')).toBeTruthy()
    })

    it("desligar o Google e salvar: o rascunho leva o interruptor", async () => {
        const onSave = vi.fn(async () => true)
        renderEditor(detail(), { onSave })
        fireEvent.click(switchOf("Google"))
        expect(switchOf("Google").checked).toBe(false)
        fireEvent.click(screen.getByRole("button", { name: /Salvar/ }))
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    })

    it("Google: Client ID, Client secret e o redirecionamento a cadastrar", async () => {
        const { container } = renderEditor()
        fireEvent.click(tab("Google"))
        await waitFor(() => expect(screen.getByLabelText(/Client ID/)).toBeTruthy())
        expect(screen.getByText("Client secret")).toBeTruthy()
        expect(screen.getByTestId("auth-google-callback").textContent).toBe(`${window.location.origin}/api/auth/callback/google`)
        expect(container.querySelector('[data-guide="auth.google"]')).toBeTruthy()
        expect(screen.queryByRole("checkbox", { name: "Google" })).toBeNull()
    })

    it("Esqueci minha senha: os quatro cards com os campos da recuperação", async () => {
        const { container } = renderEditor()
        fireEvent.click(tab("Esqueci minha senha"))
        await waitFor(() => expect(screen.getByTestId("password-reset-card-recuperacao")).toBeTruthy())
        expect(within(screen.getByTestId("password-reset-card-recuperacao")).getByLabelText(/Validade do link/)).toBeTruthy()
        expect(within(screen.getByTestId("password-reset-card-limites")).getByLabelText(/Pedidos por IP a cada hora/)).toBeTruthy()
        expect(within(screen.getByTestId("password-reset-card-email")).getByLabelText(/Corpo do e-mail/)).toBeTruthy()
        expect(within(screen.getByTestId("password-reset-card-textos")).getByLabelText(/Mensagem de link inválido/)).toBeTruthy()
        expect(container.querySelector('[data-guide="auth.recuperacao"]')).toBeTruthy()
        expect(screen.queryByTestId("password-reset-unavailable")).toBeNull()
    })

    it("SMTP sem host: avisa que a recuperação fica indisponível, com o atalho para o SMTP", async () => {
        smtp.configured = false
        renderEditor()
        fireEvent.click(tab("Esqueci minha senha"))
        const notice = await screen.findByTestId("password-reset-unavailable")
        expect(notice.textContent).toContain("SMTP não tem host")
        expect(within(notice).getByRole("link", { name: "Abrir a integração SMTP" }).getAttribute("href")).toBe("/admin/integracoes/smtp")
    })

    it("Convite por e-mail: cards, pré-visualização com a marca e o rascunho do assunto", async () => {
        const { container } = renderEditor()
        fireEvent.click(tab("Convite por e-mail"))
        await waitFor(() => expect(screen.getByTestId("invite-card-convite")).toBeTruthy())
        expect(within(screen.getByTestId("invite-card-convite")).getByLabelText(/Validade do convite/)).toBeTruthy()
        expect(within(screen.getByTestId("invite-card-email")).getByLabelText(/Texto do botão/)).toBeTruthy()
        expect(within(screen.getByTestId("invite-card-textos")).getByLabelText(/Mensagem de convite inválido/)).toBeTruthy()
        expect(container.querySelector('[data-guide="auth.convite"]')).toBeTruthy()
        await waitFor(() => expect(screen.getByTestId("invite-preview-subject").textContent).toBe("Você foi convidado para Acme"))
        const frame = within(screen.getByTestId("invite-preview")).getByTitle("Pré-visualização do convite")
        expect(frame.getAttribute("sandbox")).toBe("")
        expect(frame.getAttribute("srcdoc")).toContain("#603e4b")
        fireEvent.change(within(screen.getByTestId("invite-card-email")).getByLabelText(/Assunto do e-mail/), { target: { value: "Bem-vindo, {{nome}}" } })
        expect(screen.getByTestId("invite-preview-subject").textContent).toBe("Bem-vindo, Maria Silva")
        expect(screen.queryByTestId("invite-unavailable")).toBeNull()
    })

    it("Convite: SMTP sem host ou app que não liga o convite mostram o motivo em texto", async () => {
        smtp.configured = false
        const first = renderEditor()
        fireEvent.click(tab("Convite por e-mail"))
        const notice = await screen.findByTestId("invite-unavailable")
        expect(notice.textContent).toContain("SMTP não tem host")
        expect(within(notice).getByRole("link", { name: "Abrir a integração SMTP" })).toBeTruthy()
        first.unmount()

        smtp.configured = true
        emails.inviteConfigured = false
        renderEditor()
        fireEvent.click(tab("Convite por e-mail"))
        expect((await screen.findByTestId("invite-unavailable")).textContent).toContain("Este app não liga este e-mail")
    })

    it("Confirmação de cadastro: cards e pré-visualização", async () => {
        renderEditor()
        fireEvent.click(tab("Confirmação de cadastro"))
        await waitFor(() => expect(screen.getByTestId("signup-email-card-confirmacao")).toBeTruthy())
        expect(within(screen.getByTestId("signup-email-card-email")).getByLabelText(/Corpo do e-mail/)).toBeTruthy()
        await waitFor(() => expect(screen.getByTestId("signup-email-preview-subject").textContent).toBe("Seu cadastro em Acme está confirmado"))
        expect(screen.queryByTestId("signup-email-unavailable")).toBeNull()
    })

    it("trocar de aba com alterações não salvas pede descarte", async () => {
        renderEditor()
        fireEvent.click(switchOf("Google"))
        fireEvent.click(tab("Esqueci minha senha"))
        expect(await screen.findByText(/Descartar alterações/)).toBeTruthy()
        expect(screen.queryByTestId("password-reset-card-recuperacao")).toBeNull()
    })
})
