/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { defineIntegration, extendDefinition, type IntegrationDefinition } from "../../../src/core/definition"
import { createIntegrationRegistry } from "../../../src/core/registry"
import type { IntegrationDetailDto } from "../../../src/core/dto"
import type { IntegrationClientAdapter } from "../../../src/react/adapter"
import { hasApiDocs } from "../../../src/react/central/detail/EditorForm"
import { IntegrationsCentral } from "../../../src/react/central/IntegrationsCentral"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { authIntegration } from "../../../src/integrations/auth"
import { authClient } from "../../../src/integrations/auth/react"
import { cronsIntegration } from "../../../src/integrations/crons"
import { cronsClient } from "../../../src/integrations/crons/react"
import { engramindIntegration } from "../../../src/integrations/engramind"
import { engramindClient } from "../../../src/integrations/engramind/react"
import { gotenbergIntegration } from "../../../src/integrations/gotenberg"
import { internalApiIntegration } from "../../../src/integrations/internal-api"
import { landingIntegration } from "../../../src/integrations/landing"
import { pusherIntegration } from "../../../src/integrations/pusher"
import { smtpIntegration } from "../../../src/integrations/smtp"
import { storageS3Integration } from "../../../src/integrations/storage-s3"
import { temaIntegration } from "../../../src/integrations/tema"
import { termosIntegration } from "../../../src/integrations/termos"

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/integracoes", useSearchParams: () => new URLSearchParams() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

afterEach(cleanup)

const TITLE = "Documentação da API"
const SWAGGER_LABEL = "Documentação Swagger (OpenAPI)"
const SAVED_SWAGGER = "https://exemplo.com/openapi.json"

const WITHOUT_DOCS = [authIntegration(), temaIntegration(), termosIntegration(), landingIntegration(), pusherIntegration(), smtpIntegration(), storageS3Integration()]

const base = { streamsDebugOverPusher: true, secretFields: [] } as const
const semDocs = defineIntegration({ ...base, id: "sem-docs", name: "Sem docs", description: "Sem API", apiDocs: false, publicFields: [{ key: "nome", label: "Nome", kind: "text" }] })
const comDocs = defineIntegration({ ...base, id: "com-docs", name: "Com docs", description: "Com API", publicFields: [] })

function detail(def: IntegrationDefinition, extra: Partial<IntegrationDetailDto> = {}): IntegrationDetailDto {
    return {
        id: def.id,
        name: def.name,
        description: def.description,
        definition: def,
        publicValues: {},
        secrets: {},
        encryptionKeyConfigured: true,
        stored: true,
        health: { status: "ok", checkedAt: null, latencyMs: null, message: null },
        swaggerUrl: SAVED_SWAGGER,
        explorerAuth: null,
        ...extra,
    } as IntegrationDetailDto
}

function renderPage(defs: readonly IntegrationDefinition[], id: string, clients: IntegrationClientAdapter[] = []) {
    const registry = createIntegrationRegistry({ integrations: defs })
    const def = registry.get(id)!
    const get = vi.fn(async (url: string) => {
        if (url === `/integrations/${id}`) return { data: { success: true, data: detail(def) } }
        if (url === "/integrations") return { data: { success: true, data: [] } }
        return { data: { success: true, data: [] } }
    })
    const patch = vi.fn(async () => ({ data: { success: true, data: detail(def, { publicValues: { nome: "Novo" } }) } }))
    const api = { get, post: vi.fn(async () => ({ data: { success: true, data: {} } })), patch, put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <IntegrationsProvider registry={registry} clients={clients} api={api}>
                <IntegrationsCentral slug={(def.path ?? def.id).split("/")} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
    return { patch }
}

describe("hasApiDocs", () => {
    it("sem permissões e sem apiDocs mostra o card (padrão de antes)", () => {
        expect(hasApiDocs({})).toBe(true)
    })

    it("apiDocs: false esconde, com ou sem a permissão de explorar", () => {
        expect(hasApiDocs({ apiDocs: false })).toBe(false)
        expect(hasApiDocs({ apiDocs: false, permissions: { explore: "x.explore" } as IntegrationDefinition["permissions"] })).toBe(false)
    })

    it("com permissões, só mostra quando declara explore", () => {
        expect(hasApiDocs({ permissions: {} as IntegrationDefinition["permissions"] })).toBe(false)
        expect(hasApiDocs({ apiDocs: true, permissions: { explore: "x.explore" } as IntegrationDefinition["permissions"] })).toBe(true)
    })
})

describe("apiDocs nas definições da biblioteca", () => {
    it("as integrações sem API saem com apiDocs: false", () => {
        expect(WITHOUT_DOCS.map((def) => [def.id, def.apiDocs])).toEqual([
            ["auth", false],
            ["tema", false],
            ["termos", false],
            ["landing", false],
            ["pusher", false],
            ["smtp", false],
            ["storage_s3", false],
        ])
        for (const def of WITHOUT_DOCS) expect(hasApiDocs(def)).toBe(false)
    })

    it("as que têm documentação não declaram o campo e continuam com o card", () => {
        const withDocs = [internalApiIntegration({ specPath: "/api/v1/openapi.json" }), engramindIntegration(), cronsIntegration(), gotenbergIntegration()]
        for (const def of withDocs) {
            expect(def.apiDocs).toBeUndefined()
            expect(hasApiDocs(def)).toBe(true)
        }
    })

    it("o app traz o card de volta com extendDefinition", () => {
        expect(hasApiDocs(extendDefinition(smtpIntegration(), { apiDocs: true }))).toBe(true)
    })
})

describe("card Documentação da API nos editores", () => {
    it.each(WITHOUT_DOCS.filter((def) => def.id !== "auth").map((def) => [def.id, def] as const))("%s (editor padrão) não mostra o card", async (_id, def) => {
        renderPage([def], def.id)
        expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy()
        expect(screen.queryByText(TITLE)).toBeNull()
        expect(screen.queryByText(SWAGGER_LABEL)).toBeNull()
    })

    it("Autenticação (editor próprio) não mostra o card em nenhuma aba", async () => {
        renderPage([authIntegration()], "auth", [authClient()])
        expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy()
        for (const name of ["Geral", "Google", "Esqueci minha senha"]) {
            const tab = screen.queryByRole("tab", { name }) ?? screen.queryByRole("button", { name })
            if (tab) fireEvent.click(tab)
            expect(screen.queryByText(TITLE)).toBeNull()
            expect(screen.queryByText(SWAGGER_LABEL)).toBeNull()
        }
    })

    it("editor padrão sem apiDocs mantém o card e o explorador", async () => {
        renderPage([comDocs], "com-docs")
        expect(await screen.findByText(TITLE)).toBeTruthy()
        expect(screen.getByText(SWAGGER_LABEL)).toBeTruthy()
        const explore = screen.getByRole("button", { name: /Explorar/ })
        expect(explore.hasAttribute("disabled")).toBe(false)
    })

    it("Crons e Engramind continuam com o card e o escondem com apiDocs: false", async () => {
        renderPage([cronsIntegration()], "crons", [cronsClient()])
        expect(await screen.findByText(TITLE)).toBeTruthy()
        cleanup()
        renderPage([extendDefinition(cronsIntegration(), { apiDocs: false })], "crons", [cronsClient()])
        expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy()
        expect(screen.queryByText(TITLE)).toBeNull()
        cleanup()
        const engramindOptions = { app: "app", appName: "App" }
        renderPage([engramindIntegration()], "engramind", [engramindClient(engramindOptions)])
        expect(await screen.findByText(TITLE)).toBeTruthy()
        cleanup()
        renderPage([extendDefinition(engramindIntegration(), { apiDocs: false })], "engramind", [engramindClient(engramindOptions)])
        expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy()
        expect(screen.queryByText(TITLE)).toBeNull()
    })

    it("salvar sem o card não envia swaggerUrl (o valor gravado fica intacto)", async () => {
        const { patch } = renderPage([semDocs], "sem-docs")
        const input = await screen.findByLabelText("Nome")
        expect(screen.queryByText(TITLE)).toBeNull()
        fireEvent.change(input, { target: { value: "Novo" } })
        fireEvent.click(screen.getByRole("button", { name: "Salvar" }))
        await waitFor(() => expect(patch).toHaveBeenCalledTimes(1))
        const body = (patch.mock.calls[0] as unknown as [string, Record<string, unknown>])[1]
        expect(body).toEqual({ publicValues: { nome: "Novo" } })
        expect(body).not.toHaveProperty("swaggerUrl")
    })
})
