/**
 * @vitest-environment happy-dom
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"

/** Editor da Landing Page no navegador: sincronização do rascunho, desfazer com conflito e edição no próprio lugar. */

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

import { applyLandingOps, type LandingDocument, type LandingOp } from "../../src/integrations/landing"
import { LandingDraftSync } from "../../src/integrations/landing/react/editor/sync"
import { commandConflict, conflictMessage, emptyCommandStack, popUndo, recordCommand, type LandingCommand } from "../../src/integrations/landing/react/editor/commands"
import { LandingEditorProvider, useLandingEditor } from "../../src/integrations/landing/react/editor/controller"
import { EDITOR_CSS, MOTION_OFF_CSS } from "../../src/integrations/landing/react/editor/PreviewFrame"
import { Toolbar } from "../../src/integrations/landing/react/editor/Toolbar"
import { LandingDocumentView, LandingEditorBridgeContext, LandingText, defineLandingView } from "../../src/integrations/landing/render"
import type { LandingEditorStateDto } from "../../src/integrations/landing"
import { factory, testModel } from "./fixtures"

const op = (valor: string): LandingOp => ({ op: "set-field", bloco: "inicio-titulo", campo: "texto", valor })
const httpError = (status: number, error = "Recusado") => Object.assign(new Error("http"), { response: { status, data: { error } } })

function newSync(onRejected = vi.fn()) {
  const transport = { patch: vi.fn(async (input: { revisao: number; ops: LandingOp[] }) => ({ revisao: input.revisao + 1, documento: applyLandingOps(factory(), input.ops) })), draft: vi.fn(async () => ({ documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: "", historico: [] })) }
  const sync = new LandingDraftSync(testModel(), transport, "cliente-1", { documento: factory(), revisao: 0 }, { onRejected })
  return { sync, transport }
}

beforeEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("sincronização do rascunho", () => {
  it("digitação no mesmo campo vira um salvamento só, depois de 800 ms parado", async () => {
    vi.useFakeTimers()
    const { sync, transport } = newSync()
    sync.apply([op("A")], { key: "campo" })
    sync.apply([op("AB")], { key: "campo" })
    expect(sync.getSnapshot().status).toBe("pendente")
    expect(sync.getSnapshot().doc.secoes[1].blocos[0].conteudo.texto).toBe("AB")
    await vi.advanceTimersByTimeAsync(800)
    expect(transport.patch).toHaveBeenCalledTimes(1)
    expect(transport.patch.mock.calls[0][0]).toMatchObject({ ops: [op("AB")], confirmar: false, clientId: "cliente-1" })
    expect(sync.getSnapshot()).toMatchObject({ status: "salvo", revisao: 1 })
  })

  it("StrictMode: desligar e religar a mesma instância continua gravando a fila", async () => {
    const { sync, transport } = newSync()
    sync.dispose()
    sync.activate()
    sync.apply([op("Depois do remonte")], { confirm: true })
    await vi.waitFor(() => expect(transport.patch).toHaveBeenCalledTimes(1))
  })

  it("alteração inválida não entra na fila e volta com a mensagem", () => {
    const { sync } = newSync()
    expect(sync.apply([op("")])).toEqual({ ok: false, message: "Informe o título" })
    expect(sync.hasUnsaved).toBe(false)
  })

  it("falha de rede mantém a fila e mostra o erro; tentar novamente grava", async () => {
    const { sync, transport } = newSync()
    transport.patch.mockRejectedValueOnce(new Error("rede"))
    sync.apply([op("Novo")], { confirm: true })
    await vi.waitFor(() => expect(sync.getSnapshot().status).toBe("erro"))
    expect(sync.getSnapshot().doc.secoes[1].blocos[0].conteudo.texto).toBe("Novo")
    await sync.flush()
    expect(transport.patch).toHaveBeenCalledTimes(2)
    expect(transport.patch.mock.calls[1][0]).toMatchObject({ confirmar: true })
    expect(sync.getSnapshot().status).toBe("salvo")
  })

  it("recusa do servidor (trava, elemento removido): descarta o lote, avisa e relê o rascunho", async () => {
    const onRejected = vi.fn()
    const { sync, transport } = newSync(onRejected)
    transport.patch.mockRejectedValueOnce(httpError(409, "Fulano está editando"))
    sync.apply([op("Meu")], { confirm: true })
    await vi.waitFor(() => expect(onRejected).toHaveBeenCalledWith("Fulano está editando"))
    await vi.waitFor(() => expect(transport.draft).toHaveBeenCalled())
    expect(sync.getSnapshot().doc.secoes[1].blocos[0].conteudo.texto).toBe("Olá")
    expect(sync.hasUnsaved).toBe(false)
  })

  it("evento de outra sessão relê o rascunho; o da própria sessão é ignorado", async () => {
    const { sync, transport } = newSync()
    sync.remotePatched({ revisao: 5, clientId: "cliente-1" })
    sync.remotePatched({ revisao: 5, clientId: "outro", blocos: ["inicio-titulo"], porNome: "Fulano" })
    await vi.waitFor(() => expect(transport.draft).toHaveBeenCalledTimes(1))
  })
})

describe("desfazer", () => {
  const command = (key: string | null, at: number, revisao = 1): LandingCommand => ({ label: "x", ops: [op(String(at))], inverse: [op("Olá")], blocks: ["inicio-titulo"], revisao, key, at })

  it("digitação no mesmo campo vira um passo; outra chave, outro passo", () => {
    let stack = recordCommand(emptyCommandStack(), command("k", 0))
    stack = recordCommand(stack, command("k", 500))
    stack = recordCommand(stack, command("outra", 600))
    expect(stack.past).toHaveLength(2)
    expect(stack.past[0].ops).toEqual([op("500")])
    expect(popUndo(stack).command?.key).toBe("outra")
  })

  it("elemento alterado depois por outra pessoa: pula e avisa quem foi", () => {
    const changes = new Map([["inicio-titulo", { by: "Fulano", revisao: 3 }]])
    expect(commandConflict(command(null, 0, 2), changes, () => null)).toBe("Fulano")
    expect(commandConflict(command(null, 0, 4), changes, () => null)).toBeNull()
    expect(commandConflict(command(null, 0, 4), new Map(), () => "Beltrano")).toBe("Beltrano")
    expect(conflictMessage("Fulano")).toBe("Não foi possível desfazer: Fulano alterou este elemento")
  })
})

describe("edição no próprio lugar", () => {
  const view = defineLandingView<unknown>({
    Page: ({ children }) => <div>{children}</div>,
    sections: {},
    blocks: { titulo: ({ block }) => <LandingText as="h2" field="texto" value={String(block.conteudo.texto)} />, texto: ({ block }) => <LandingText as="p" field="texto" value={String(block.conteudo.texto)} /> },
  })
  const state = (doc: LandingDocument): LandingEditorStateDto => ({
    capacidades: { ver: true, editar: true, ia: true, publicar: true },
    vigente: null,
    historico: [],
    documentoVigente: doc,
    rascunho: { documento: doc, revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
  })

  function Start({ field = "texto" }: { field?: string }) {
    const editor = useLandingEditor()
    return (
      <>
        <button type="button" onClick={() => editor.startEditing("inicio-titulo", field)}>
          editar
        </button>
        <button type="button" onClick={editor.undo}>
          desfazer
        </button>
        <LandingEditorBridgeContext.Provider value={editor.bridge}>
          <LandingDocumentView model={testModel()} view={view} document={editor.doc} context={null} />
        </LandingEditorBridgeContext.Provider>
      </>
    )
  }

  const wrap = (children: ReactNode) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>

  beforeEach(() => {
    api.patch.mockImplementation(async (input: { revisao: number; ops: LandingOp[] }) => ({ revisao: input.revisao + 1, documento: applyLandingOps(factory(), input.ops) }))
    api.draft.mockResolvedValue({ documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: "", historico: [] })
  })

  const open = () => {
    render(wrap(<LandingEditorProvider options={{ model: testModel(), view, previewContext: null }} state={state(factory())}>
      <Start />
    </LandingEditorProvider>))
    fireEvent.click(screen.getByText("editar"))
    const box = screen.getByRole("textbox", { name: "Editar texto" })
    expect(box.textContent).toBe("Olá")
    return box
  }

  it("Enter confirma (grava na hora, com histórico) e o texto aparece na prévia", async () => {
    const box = open()
    box.textContent = "Novo título"
    fireEvent.input(box)
    fireEvent.keyDown(box, { key: "Enter" })
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith(expect.objectContaining({ confirmar: true, ops: [op("Novo título")] })))
    expect(screen.queryByRole("textbox")).toBeNull()
    expect(screen.getByText("Novo título").tagName).toBe("H2")
  })

  it("Esc cancela e devolve o texto anterior", async () => {
    const box = open()
    box.textContent = "Rascunho descartado"
    fireEvent.input(box)
    fireEvent.keyDown(box, { key: "Escape" })
    await waitFor(() => expect(screen.getByText("Olá").tagName).toBe("H2"))
    expect(screen.queryByText("Rascunho descartado")).toBeNull()
  })

  it("sair do campo confirma; campo vazio volta ao anterior com aviso", async () => {
    const box = open()
    box.textContent = "   "
    fireEvent.input(box)
    fireEvent.blur(box)
    await waitFor(() => expect(toast.warning).toHaveBeenCalledWith("O texto não pode ficar vazio: voltou ao anterior."))
    expect(screen.getByText("Olá").tagName).toBe("H2")
  })

  it("desfazer volta ao texto anterior à edição", async () => {
    const box = open()
    box.textContent = "Trocado"
    fireEvent.input(box)
    fireEvent.keyDown(box, { key: "Enter" })
    await waitFor(() => expect(screen.getByText("Trocado")).toBeTruthy())
    await act(async () => fireEvent.click(screen.getByText("desfazer")))
    await waitFor(() => expect(screen.getByText("Olá").tagName).toBe("H2"))
  })
})

describe("travas no navegador", () => {
  const view = defineLandingView<unknown>({ Page: ({ children }) => <div>{children}</div>, sections: {}, blocks: { titulo: ({ block }) => <LandingText as="h2" field="texto" value={String(block.conteudo.texto)} /> } })
  const state: LandingEditorStateDto = {
    capacidades: { ver: true, editar: true, ia: true, publicar: true },
    vigente: null,
    historico: [],
    documentoVigente: factory(),
    rascunho: { documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
  }

  function Probe() {
    const editor = useLandingEditor()
    return (
      <>
        <span data-testid="travado">{editor.lockedBy("inicio-titulo") ?? "livre"}</span>
        <button type="button" onClick={() => editor.apply([op("Mudei")], { label: "x", confirm: true })}>
          aplicar
        </button>
        <button type="button" onClick={() => editor.startEditing("inicio-titulo", "texto")}>
          editar
        </button>
        <LandingEditorBridgeContext.Provider value={editor.bridge}>
          <LandingDocumentView model={testModel()} view={view} document={editor.doc} context={null} />
        </LandingEditorBridgeContext.Provider>
      </>
    )
  }

  it("elemento travado por outra pessoa: edição e alteração recusadas com o nome, nada enviado", async () => {
    api.locks.mockResolvedValue([{ blocoId: "inicio-titulo", dono: "u2", donoNome: "Fulano", clientId: "outra-sessao", motivo: "pessoa", propostaId: null }])
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LandingEditorProvider options={{ model: testModel(), view, previewContext: null }} state={state}>
          <Probe />
        </LandingEditorProvider>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(screen.getByTestId("travado").textContent).toBe("Fulano"))
    fireEvent.click(screen.getByText("aplicar"))
    expect(toast.warning).toHaveBeenCalledWith("Fulano está editando este elemento. Aguarde a liberação.")
    fireEvent.click(screen.getByText("editar"))
    expect(screen.queryByRole("textbox")).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(api.patch).not.toHaveBeenCalled()
  })
})

describe("switch \"Animações\" da barra", () => {
  const view = defineLandingView<unknown>({ Page: ({ children }) => <div>{children}</div>, sections: {}, blocks: {} })
  const state = (editar: boolean): LandingEditorStateDto => ({
    capacidades: { ver: true, editar, ia: false, publicar: false },
    vigente: null,
    historico: [],
    documentoVigente: factory(),
    rascunho: editar ? { documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] } : null,
  })

  function Probe() {
    const editor = useLandingEditor()
    return <span data-testid="animacoes">{`${editor.animations}:${editor.animationsRun}`}</span>
  }

  const open = (editar = true) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LandingEditorProvider options={{ model: testModel(), view, previewContext: null }} state={state(editar)}>
          <Toolbar scale={1} fullscreen={false} onFullscreen={() => {}} onPublish={() => {}} onDiscard={() => {}} />
          <Probe />
        </LandingEditorProvider>
      </QueryClientProvider>,
    )

  it("começa ligado; pausar e religar remonta a prévia (as entradas tocam de novo)", () => {
    open()
    const toggle = screen.getByRole("checkbox", { name: "Animações" })
    expect((toggle as HTMLInputElement).checked).toBe(true)
    expect(screen.getByTestId("animacoes").textContent).toBe("true:0")
    fireEvent.click(toggle)
    expect(screen.getByTestId("animacoes").textContent).toBe("false:0")
    fireEvent.click(screen.getByRole("checkbox", { name: "Animações" }))
    expect(screen.getByTestId("animacoes").textContent).toBe("true:1")
  })

  it("aparece também para quem só pode ver (sem \"Mostrar editáveis\")", () => {
    open(false)
    expect(screen.getByRole("checkbox", { name: "Animações" })).toBeTruthy()
    expect(screen.queryByRole("checkbox", { name: "Mostrar editáveis" })).toBeNull()
  })
})

describe("estilo do editor na prévia", () => {
  it("não congela mais as entradas; o estilo de pausa congela as marcadas e esconde o laço", () => {
    expect(EDITOR_CSS).not.toContain("[data-landing-motion]")
    expect(MOTION_OFF_CSS).toContain("[data-landing-motion]{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}")
    expect(MOTION_OFF_CSS).toContain('[data-landing-motion="loop"]{display:none!important}')
  })
})
