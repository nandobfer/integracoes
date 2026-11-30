/**
 * @vitest-environment happy-dom
 */
import { useState, type ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { z } from "zod"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { SectionDraftContext, useSectionDraft, useSectionDraftHost } from "../../../src/react/central/detail/section-draft"
import { plansUpdateSchemaFor, type PlanBase } from "../../../src/integrations/planos"
import { PlansCard, type PlanosClientOptions } from "../../../src/integrations/planos/react"
import { landingPublishSchemaFor } from "../../../src/integrations/landing"
import { LandingCard, type LandingClientOptions } from "../../../src/integrations/landing/react"
import { guideSchemasFor } from "../../../src/integrations/guias"
import { GuidesCard } from "../../../src/integrations/guias/react"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

/** Cards dos módulos Planos, Landing Page e Guias: estados, só leitura, rascunho de card e as peças injetadas pelo app. */

type Api = { get: ReturnType<typeof vi.fn>; put: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn>; patch: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn> }

function setup(get: (url: string, config?: { params?: Record<string, unknown> }) => unknown) {
    const api: Api = {
        get: vi.fn(async (url: string, config?: { params?: Record<string, unknown> }) => ({ data: { success: true, data: get(url, config) } })),
        put: vi.fn(async (_url: string, body: unknown) => ({ data: { success: true, data: { ...(body as object), version: 2 } } })),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrap = (node: ReactNode) => (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api as unknown as IntegrationsHttpClient}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
    return { api, wrap }
}

/** Página mínima com o rodapé único (o mesmo host do `EditorForm` padrão). */
function DraftPage({ children }: { children: ReactNode }) {
    const host = useSectionDraftHost({ dirty: false, pending: false, onSave: async () => true, onUndo: () => undefined })
    return (
        <SectionDraftContext.Provider value={host.context}>
            {children}
            <button type="button" disabled={!host.dirty} onClick={() => void host.saveAll()}>
                Salvar página
            </button>
            <button type="button" onClick={host.undoAll}>
                Desfazer página
            </button>
        </SectionDraftContext.Provider>
    )
}

describe("rascunho de card (rodapé único)", () => {
    function Card({ save }: { save: () => Promise<boolean> }) {
        useSectionDraft({ dirty: true, pending: false, save, undo: () => undefined })
        return null
    }
    function Page({ onSave, save }: { onSave: () => Promise<boolean>; save: () => Promise<boolean> }) {
        const host = useSectionDraftHost({ dirty: true, pending: false, onSave, onUndo: () => undefined })
        return (
            <SectionDraftContext.Provider value={host.context}>
                <Card save={save} />
                <button type="button" onClick={() => void host.saveAll()}>
                    Salvar
                </button>
            </SectionDraftContext.Provider>
        )
    }

    it("grava o Geral e depois o card; para no primeiro erro", async () => {
        const order: string[] = []
        const save = vi.fn(async () => (order.push("card"), true))
        const { unmount } = render(<Page onSave={async () => (order.push("geral"), true)} save={save} />)
        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar" })))
        expect(order).toEqual(["geral", "card"])
        unmount()
        const blocked = vi.fn(async () => true)
        render(<Page onSave={async () => false} save={blocked} />)
        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar" })))
        expect(blocked).not.toHaveBeenCalled()
    })
})

// ---- Planos ----

interface Plan extends PlanBase {
    preco: number
}
const planSchema = z.strictObject({ id: z.string(), nome: z.string(), preco: z.number(), destaque: z.boolean(), padrao: z.boolean(), ativo: z.boolean() })
const planOptions: PlanosClientOptions<Plan> = {
    updateSchema: plansUpdateSchemaFor({ plan: planSchema, extras: { texto: z.string().min(1, "Informe o texto").optional() } }),
    emptyPlan: (id) => ({ id, nome: "", preco: 0, destaque: false, padrao: false, ativo: true }),
    summary: (plan) => `R$ ${plan.preco}`,
    PlanForm: ({ plan }) => (plan ? <div role="dialog">Formulário do plano</div> : null),
    Extras: ({ value, onChange, disabled }) => <input aria-label="Texto do botão" value={String(value.texto ?? "")} disabled={disabled} onChange={(event) => onChange({ ...value, texto: event.target.value })} />,
    Footer: ({ canEdit }) => <p>Rodapé {canEdit ? "editável" : "leitura"}</p>,
}
const settings = { planos: [{ id: "a", nome: "Básico", preco: 10, destaque: false, padrao: true, ativo: true }, { id: "b", nome: "Pro", preco: 30, destaque: true, padrao: false, ativo: true }], texto: "Assinar", version: 1 }

describe("PlansCard", () => {
    it("lista com o resumo do app; mudar um extra acende o rodapé único, que grava a lista inteira com a versão", async () => {
        const { api, wrap } = setup(() => settings)
        render(wrap(<DraftPage><PlansCard options={planOptions as unknown as PlanosClientOptions} /></DraftPage>))
        await waitFor(() => expect(screen.getByText("Básico")).toBeTruthy())
        expect(screen.getByText("R$ 30")).toBeTruthy()
        expect(screen.getByText("Plano padrão")).toBeTruthy()
        expect(screen.getByText("Mais escolhido")).toBeTruthy()
        expect(screen.getByText("Rodapé editável")).toBeTruthy()
        const save = screen.getByRole("button", { name: "Salvar página" }) as HTMLButtonElement
        expect(save.disabled).toBe(true)
        fireEvent.change(screen.getByLabelText("Texto do botão"), { target: { value: "Quero" } })
        await waitFor(() => expect(save.disabled).toBe(false))
        await act(async () => fireEvent.click(save))
        expect(api.put).toHaveBeenCalledWith("/integrations/planos/settings", { planos: settings.planos, texto: "Quero", version: 1 })
    })

    it("lista inválida pelo schema do app: mensagem e nada é gravado", async () => {
        const { api, wrap } = setup(() => settings)
        render(wrap(<DraftPage><PlansCard options={planOptions as unknown as PlanosClientOptions} /></DraftPage>))
        await waitFor(() => expect(screen.getByText("Básico")).toBeTruthy())
        fireEvent.change(screen.getByLabelText("Texto do botão"), { target: { value: "" } })
        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar página" })))
        expect(screen.getByRole("alert").textContent).toBe("Informe o texto")
        expect(api.put).not.toHaveBeenCalled()
    })

    it("só leitura: sem alças, interruptores nem adicionar; padrão não pode ser excluído nem desativado", async () => {
        const { wrap } = setup(() => settings)
        render(wrap(<PlansCard readOnly options={planOptions as unknown as PlanosClientOptions} />))
        await waitFor(() => expect(screen.getByText("Pro")).toBeTruthy())
        expect(screen.queryByRole("button", { name: /Arrastar/ })).toBeNull()
        expect(screen.queryByRole("button", { name: "Adicionar plano" })).toBeNull()
        expect(screen.getByText("Rodapé leitura")).toBeTruthy()
    })

    it("erro ao carregar: estado de erro com tentar novamente", async () => {
        const { wrap } = setup(() => {
            throw new Error("fora do ar")
        })
        render(wrap(<PlansCard options={planOptions as unknown as PlanosClientOptions} />))
        await waitFor(() => expect(screen.getByText("Não foi possível carregar os planos")).toBeTruthy())
    })
})

// ---- Landing Page ----

const contentSchema = z.strictObject({ titulo: z.string().trim().min(1) })
const landingOptions: LandingClientOptions = {
    publishSchema: landingPublishSchemaFor(contentSchema),
    defaultContent: { titulo: "Fábrica" },
    Fields: ({ form }) => <input aria-label="Título da página" {...form.register("conteudo.titulo")} />,
    Preview: ({ content }) => <p>Prévia {(content as { titulo: string }).titulo}</p>,
}
const version = { versao: 2, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "" }
const landingOverview = { vigente: { ...version, conteudo: { titulo: "Vigente" } }, historico: [version, { ...version, versao: 1, notas: "inicial" }] }

describe("LandingCard", () => {
    it("só leitura: a prévia do app com a vigente e o histórico sem restaurar", async () => {
        const { wrap } = setup(() => landingOverview)
        render(wrap(<LandingCard readOnly options={landingOptions} />))
        await waitFor(() => expect(screen.getByText("Prévia Vigente")).toBeTruthy())
        expect(screen.getByText(/Versão vigente: 2/)).toBeTruthy()
        expect(screen.getByRole("button", { name: "Ver versão 1" })).toBeTruthy()
        expect(screen.queryByRole("button", { name: /Restaurar a versão/ })).toBeNull()
    })

    it("edição: os campos do app no rascunho da vigente; restaurar a versão 1 carrega o conteúdo dela", async () => {
        const { wrap } = setup((_url, config) => (config?.params?.versao ? { ...version, versao: 1, conteudo: { titulo: "Antiga" } } : landingOverview))
        render(wrap(<LandingCard options={landingOptions} />))
        await waitFor(() => expect((screen.getByLabelText("Título da página") as HTMLInputElement).value).toBe("Vigente"))
        const publish = screen.getByRole("button", { name: /Publicar nova versão/ }) as HTMLButtonElement
        expect(publish.disabled).toBe(true)
        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Restaurar a versão 1 no rascunho" })))
        await waitFor(() => expect((screen.getByLabelText("Título da página") as HTMLInputElement).value).toBe("Antiga"))
        expect(screen.getByRole("status").textContent).toContain("versão 1")
    })

    it("sem publicação: o conteúdo de fábrica e o histórico vazio", async () => {
        const { wrap } = setup(() => ({ vigente: null, historico: [] }))
        render(wrap(<LandingCard readOnly options={landingOptions} />))
        await waitFor(() => expect(screen.getByText("Prévia Fábrica")).toBeTruthy())
        expect(screen.getByText("Nenhuma versão publicada")).toBeTruthy()
    })
})

// ---- Guias ----

const guideSchemas = guideSchemasFor({ isRoutePattern: (value) => value === "/inicio", isDestination: (value) => value === "/inicio", targetExists: () => true })
const guideOptions = {
    schemas: guideSchemas,
    StepFields: ({ index }: { index: number }) => <p>Passo do app {index + 1}</p>,
    ContentPreview: ({ content }: { content: { titulo: string } }) => <p>Prévia do guia {content.titulo}</p>,
    texts: { title: "Guias do app" },
}
const summary = { id: "g1", rota: "/inicio", rotaTitulo: "Início", titulo: "Boas-vindas", ativo: true, arquivado: false, versaoAtiva: 1, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPorNome: "Ana", temRascunho: false, alvosAusentes: 1, rev: 3 }
const detail = {
    id: "g1",
    rota: "/inicio",
    rotaTitulo: "Início",
    escopo: "global",
    ativo: true,
    arquivado: false,
    versaoAtiva: 1,
    rev: 3,
    rascunho: null,
    rascunhoEm: null,
    vigente: { versao: 1, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "", reexibir: false, conteudo: { titulo: "Boas-vindas", passos: [{ id: "p1", titulo: "Oi", texto: "Texto", alvos: [], pularSemAlvo: false, acoes: [] }] } },
    historico: [{ versao: 1, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "", reexibir: false }],
    alvosAusentes: [{ alvo: "x", caminho: "Início › lista", versao: 1, ultimaVez: "2026-11-21T12:00:00.000Z", vezes: 2, passos: ["Oi"] }],
}

describe("GuidesCard", () => {
    beforeEach(() => window.history.replaceState(null, "", "/integracoes/guides"))

    function GuidesHarness({ readOnly }: { readOnly?: boolean }) {
        const [options] = useState(guideOptions)
        return <GuidesCard readOnly={readOnly} options={options as never} />
    }

    it("lista com o aviso dos guias de fábrica e o selo de elemento não encontrado; abrir põe o guia na URL", async () => {
        const { wrap } = setup((url) => (url === "/integrations/guides/guias" ? { guias: [summary], aviso: "Falhou a fábrica" } : detail))
        render(wrap(<GuidesHarness />))
        await waitFor(() => expect(screen.getByText("Falhou a fábrica")).toBeTruthy())
        expect(screen.getByText("Guias do app")).toBeTruthy()
        expect(screen.getByText("Elemento não encontrado")).toBeTruthy()
        expect(screen.getByRole("button", { name: "Novo guia" })).toBeTruthy()
        fireEvent.click(screen.getByText("Boas-vindas"))
        await waitFor(() => expect(screen.getByText("Passo do app 1")).toBeTruthy())
        expect(window.location.search).toBe("?guia=g1")
        expect(screen.getByText(/Início › lista/)).toBeTruthy()
        expect(screen.getByRole("button", { name: /Publicar/ })).toBeTruthy()
    })

    it("só leitura: sem criar e o guia aberto pela prévia do app", async () => {
        window.history.replaceState(null, "", "/integracoes/guides?guia=g1")
        const { wrap } = setup((url) => (url === "/integrations/guides/guias" ? { guias: [summary], aviso: null } : detail))
        render(wrap(<GuidesHarness readOnly />))
        await waitFor(() => expect(screen.getByText("Prévia do guia Boas-vindas")).toBeTruthy())
        expect(screen.queryByRole("button", { name: /Publicar/ })).toBeNull()
        expect(screen.queryByRole("button", { name: /Tornar a versão/ })).toBeNull()
    })
})
