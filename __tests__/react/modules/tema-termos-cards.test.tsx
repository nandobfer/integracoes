/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { ThemeSettingsCard } from "../../../src/integrations/tema/react"
import { LegalTermsCard } from "../../../src/integrations/termos/react"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

/** Cards dos módulos Tema e Termos: estados, só leitura, prévia do app e o Markdown do app. */

function setup(get: (url: string) => unknown) {
    const api = { get: vi.fn(async (url: string) => ({ data: { success: true, data: get(url) } })), patch: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return (node: ReactNode) => (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api} slots={{ renderMarkdown: (text) => <article data-markdown>{text}</article> }}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
}

const assets = [{ id: "logo", label: "Logo", description: "Logo claro.", fallback: "/brand/logo.webp" }]

describe("ThemeSettingsCard", () => {
    it("mostra a cor salva, a prévia do app e o arquivo de fábrica; edita com os botões do próprio card", async () => {
        const wrap = setup(() => ({ primaria: "#112233", version: 3, assets: { logo: { url: "/brand/logo.webp", personalizado: false, atualizadoEm: null } } }))
        render(wrap(<ThemeSettingsCard options={{ defaultPrimary: "#7C3AED", assets, preview: ({ primaria }) => <p>Prévia {primaria}</p> }} />))
        await waitFor(() => expect(screen.getByText("Prévia #112233")).toBeTruthy())
        expect((screen.getByLabelText("Cor primária") as HTMLInputElement).value).toBe("#112233")
        expect(screen.getByText(/Usando o arquivo de fábrica/)).toBeTruthy()
        expect(screen.getByRole("button", { name: "Voltar ao padrão" })).toBeTruthy()
        expect(screen.getByRole("button", { name: /Enviar/ })).toBeTruthy()
    })

    it("só leitura: sem botões de editar", async () => {
        const wrap = setup(() => ({ primaria: null, version: 0, assets: { logo: { url: "/brand/logo.webp", personalizado: false, atualizadoEm: null } } }))
        render(wrap(<ThemeSettingsCard readOnly options={{ defaultPrimary: "#7C3AED", assets }} />))
        await waitFor(() => expect(screen.getByText("Logo")).toBeTruthy())
        expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
        expect(screen.queryByRole("button", { name: /Enviar/ })).toBeNull()
    })
})

describe("LegalTermsCard", () => {
    const overview = { vigente: { versao: 2, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "", termosDeUso: "# Termos v2", politicaPrivacidade: "# Privacidade" }, historico: [{ versao: 2, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "" }, { versao: 1, publicadoEm: "2026-11-01T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "inicial" }] }

    it("só leitura: a vigente pelo Markdown do app e o histórico com a vigente marcada", async () => {
        const wrap = setup(() => overview)
        const { container } = render(wrap(<LegalTermsCard readOnly />))
        await waitFor(() => expect(screen.getByText(/Versão vigente: 2/)).toBeTruthy())
        expect(container.querySelector("[data-markdown]")?.textContent).toBe("# Termos v2")
        expect(screen.getByText("Vigente")).toBeTruthy()
        expect(screen.getByRole("button", { name: "Ver versão 1" })).toBeTruthy()
        expect(screen.queryByRole("button", { name: "Publicar nova versão" })).toBeNull()
    })

    it("edição: o campo de Markdown do app recebe o texto da vigente", async () => {
        const wrap = setup(() => overview)
        render(wrap(<LegalTermsCard options={{ MarkdownField: ({ id, value }) => <textarea data-testid={id} readOnly value={value} /> }} />))
        await waitFor(() => expect((screen.getByTestId("legal-termos") as HTMLTextAreaElement).value).toBe("# Termos v2"))
        expect(screen.getByRole("button", { name: "Publicar nova versão" })).toBeTruthy()
    })

    it("sem versão: estado vazio no histórico", async () => {
        const wrap = setup(() => ({ vigente: null, historico: [] }))
        render(wrap(<LegalTermsCard readOnly />))
        await waitFor(() => expect(screen.getByText("Nenhuma versão publicada")).toBeTruthy())
    })
})
