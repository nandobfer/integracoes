/**
 * @vitest-environment happy-dom
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useEffect } from "react"

/** Painel do editor (MON-9): aba Movimento, "Itens do menu", destino com aviso, "Nome da seção" e "Tocar de novo". */

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
const api = vi.hoisted(() => ({
  patch: vi.fn(),
  draft: vi.fn(),
  css: vi.fn(async () => ({ hash: "h", css: "", classesInvalidas: [] })),
  locks: vi.fn(async () => [] as unknown[]),
  lock: vi.fn(async () => [] as unknown[]),
  unlock: vi.fn(async () => ({ ok: true })),
  heartbeat: vi.fn(async () => ({ ok: true })),
}))
vi.mock("../../src/integrations/landing/react/editor/api", async (original) => {
  const actual = await original<typeof import("../../src/integrations/landing/react/editor/api")>()
  return { ...actual, landingEditorApi: { ...actual.landingEditorApi, ...api } }
})

import { applyLandingOps, type LandingDocument, type LandingEditorStateDto, type LandingKitModel, type LandingOp } from "../../src/integrations/landing"
import { LandingEditorProvider, useLandingEditor, type LandingSelection } from "../../src/integrations/landing/react/editor/controller"
import { SidePanel } from "../../src/integrations/landing/react/editor/SidePanel"
import { LandingDocumentView, LandingEditorBridgeContext, defineLandingView, type LandingBlockRenderProps } from "../../src/integrations/landing/render"
import { motionModel, testModel } from "./fixtures"

const state = (doc: LandingDocument): LandingEditorStateDto => ({
  capacidades: { ver: true, editar: true, ia: false, publicar: true },
  vigente: null,
  historico: [],
  documentoVigente: doc,
  rascunho: { documento: doc, revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
})

let mounts = 0
function Counted({ block }: LandingBlockRenderProps) {
  useEffect(() => {
    mounts++
  }, [])
  return <h2>{String(block.conteudo.texto)}</h2>
}
const view = defineLandingView<unknown>({ Page: ({ children }) => <div>{children}</div>, sections: {}, blocks: { titulo: Counted } })

function Harness({ model, select }: { model: LandingKitModel; select?: LandingSelection }) {
  const editor = useLandingEditor()
  return (
    <>
      <button type="button" onClick={() => editor.select(select ?? null)}>
        selecionar
      </button>
      <LandingEditorBridgeContext.Provider value={editor.bridge}>
        <LandingDocumentView model={model} view={view} document={editor.doc} context={null} />
      </LandingEditorBridgeContext.Provider>
      <SidePanel aiChosen={new Set()} onAiChosen={() => {}} />
    </>
  )
}

const open = (model: LandingKitModel, doc: LandingDocument = structuredClone(model.fabrica), select?: LandingSelection) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LandingEditorProvider options={{ model, view, previewContext: null }} state={state(doc)}>
        <Harness model={model} select={select} />
      </LandingEditorProvider>
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mounts = 0
  api.patch.mockImplementation(async (input: { revisao: number; ops: LandingOp[] }) => ({ revisao: input.revisao + 1, documento: applyLandingOps(motionModel().fabrica, input.ops) }))
})

const tabs = () => screen.getAllByRole("radio").map((tab) => tab.textContent)

describe("aba Movimento", () => {
  it("aparece só com o catálogo no kit", () => {
    open(testModel())
    expect(tabs()).not.toContain("Movimento")
  })

  it("bloco selecionado: entrada, duração e atraso; cartões também mostram hover e detalhes; seção mostra a sequência", async () => {
    open(motionModel(), undefined, { kind: "block", id: "recursos-cartoes" })
    fireEvent.click(screen.getByText("selecionar"))
    fireEvent.click(screen.getByRole("radio", { name: "Movimento" }))
    expect(screen.getByText("Entrada")).toBeTruthy()
    expect(screen.getByText("Duração da entrada")).toBeTruthy()
    expect(screen.getByText("Ao passar o mouse")).toBeTruthy()
    expect(screen.getByText("Cartões um depois do outro")).toBeTruthy()
    expect(screen.queryByText("Animação contínua")).toBeNull()
  })

  it("\"Tocar de novo\" remonta só o elemento (a entrada toca outra vez)", async () => {
    open(motionModel(), undefined, { kind: "block", id: "inicio-titulo" })
    fireEvent.click(screen.getByText("selecionar"))
    fireEvent.click(screen.getByRole("radio", { name: "Movimento" }))
    const before = mounts
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Tocar de novo/ })))
    expect(mounts).toBe(before + 1)
  })
})

describe("aba Página com o menu do kit", () => {
  it("\"Itens do menu\" no lugar de \"Nomes no menu\": adicionar grava na lista do bloco", async () => {
    open(motionModel())
    expect(screen.queryByText("Nomes no menu")).toBeNull()
    const menu = screen.getByRole("region", { name: "Itens do menu" })
    expect(within(menu).getByText("Itens (1 de 8)")).toBeTruthy()
    await act(async () => fireEvent.click(within(menu).getByRole("button", { name: "Adicionar item" })))
    await waitFor(() => expect(api.patch).toHaveBeenCalled())
    const sent = api.patch.mock.calls[0][0] as { ops: LandingOp[] }
    expect(sent.ops[0]).toMatchObject({ op: "set-field", bloco: "topo-menu", campo: "itens" })
    expect((sent.ops[0] as { valor: unknown[] }).valor).toHaveLength(2)
    expect(screen.getByText("Animações da página")).toBeTruthy()
  })

  it("destino para seção escondida mostra o aviso de que o item não aparece", () => {
    const doc = structuredClone(motionModel().fabrica)
    doc.secoes[2].visivel = false
    open(motionModel(), doc)
    expect(screen.getByTestId("landing-destination-warning").textContent).toContain("não aparece na página")
  })

  it("sem o menu do kit, continua \"Nomes no menu\" (Zaturno)", () => {
    open(testModel())
    expect(screen.getByText("Nomes no menu")).toBeTruthy()
    expect(screen.queryByText("Itens do menu")).toBeNull()
  })

  it("seção selecionada mostra \"Nome da seção\" (opcional)", () => {
    open(motionModel(), undefined, { kind: "section", id: "recursos" })
    fireEvent.click(screen.getByText("selecionar"))
    fireEvent.click(screen.getByRole("radio", { name: "Elemento" }))
    expect((screen.getByLabelText(/Nome da seção/) as HTMLInputElement).value).toBe("Recursos")
  })
})
