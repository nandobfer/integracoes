/**
 * @vitest-environment happy-dom
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Barra da proposta do Designer de bloco (MON-11): o pedido nunca some sem desfecho. Com erro, a barra mostra o motivo e
 * oferece "Tentar de novo" (reabre o pedido preenchido no mesmo elemento) e "Fechar" (descarta).
 */

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("../../src/integrations/landing/react/editor/api", async (original) => {
  const actual = await original<typeof import("../../src/integrations/landing/react/editor/api")>()
  return {
    ...actual,
    landingEditorApi: { ...actual.landingEditorApi, css: vi.fn(async () => ({ hash: "h", css: "", classesInvalidas: [] })), locks: vi.fn(async () => []), heartbeat: vi.fn(async () => ({ ok: true })) },
  }
})

import type { LandingAiProposalDto, LandingEditorStateDto } from "../../src/integrations/landing"
import { BlockAiPopover, LandingAiContext, type BlockAiTarget } from "../../src/integrations/landing/react/editor/ai/BlockAiPopover"
import { ProposalBar } from "../../src/integrations/landing/react/editor/ai/ProposalBar"
import { LandingEditorProvider } from "../../src/integrations/landing/react/editor/controller"
import { defineLandingView } from "../../src/integrations/landing/render"
import { factory, testModel } from "./fixtures"

const view = defineLandingView<unknown>({ Page: ({ children }) => <div>{children}</div>, sections: {}, blocks: {} })
const state: LandingEditorStateDto = {
  capacidades: { ver: true, editar: true, ia: true, publicar: false },
  vigente: null,
  historico: [],
  documentoVigente: factory(),
  rascunho: { documento: factory(), revisao: 0, baseVersao: 0, atualizadoEm: new Date().toISOString(), historico: [] },
}

const proposal = (extra: Partial<LandingAiProposalDto> = {}): LandingAiProposalDto => ({
  id: "p".repeat(32),
  tipo: "bloco",
  status: "erro",
  pedido: "Deixe só 3 etapas",
  por: "u1",
  porNome: "Pessoa",
  clientId: "c1",
  mensagem: "A proposta da IA não passou nas regras do editor: Use no máximo 6 itens",
  aguardando: [],
  itens: [{ blocoId: "inicio-titulo", rotulo: "Título · Início", acao: "alterar", status: "erro", depois: null, destino: null, instrucao: "Deixe só 3 etapas", recusa: null, alternativa: null, erro: "x", exigeAceite: false }],
  avisos: [],
  criadoEm: new Date().toISOString(),
  atualizadoEm: new Date().toISOString(),
  ...extra,
})

const ai = { busy: false, discard: vi.fn(async () => ({ ok: true })), apply: vi.fn(), requestBlock: vi.fn(), data: { bloco: { disponivel: true, motivo: null } }, blockProposal: null as LandingAiProposalDto | null }

/** Mesma ligação do editor: a barra pede "Tentar de novo" e o popover abre no elemento com o pedido. */
function Harness() {
  const [target, setTarget] = useState<BlockAiTarget | null>(null)
  return (
    <>
      <ProposalBar onRetry={(blockId, pedido, point) => setTarget({ blockId, point, pedido })} />
      <BlockAiPopover target={target} onClose={() => setTarget(null)} />
    </>
  )
}

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LandingEditorProvider options={{ model: testModel(), view, previewContext: null }} state={state}>
        <LandingAiContext.Provider value={ai as never}>
          <Harness />
        </LandingAiContext.Provider>
      </LandingEditorProvider>
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  ai.blockProposal = proposal()
})

describe("ProposalBar com erro (MON-11)", () => {
  it("mostra o elemento e a frase do motivo, com a sugestão da recusa", () => {
    ai.blockProposal = proposal({ mensagem: "Imagens não cabem num título", itens: [{ ...proposal().itens[0], status: "recusado", alternativa: "Transformar em slot" }] })
    open()
    const bar = screen.getByRole("alert")
    expect(bar.textContent).toContain("Título · Início")
    expect(bar.textContent).toContain("Imagens não cabem num título")
    expect(bar.textContent).toContain("Sugestão: Transformar em slot")
    expect(within(bar).getByRole("button", { name: "Tentar de novo" })).toBeTruthy()
    expect(within(bar).queryByRole("button", { name: "Aplicar" })).toBeNull()
  })

  it("\"Tentar de novo\" fecha o erro e reabre o pedido preenchido no mesmo elemento", async () => {
    open()
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(ai.discard).toHaveBeenCalledWith("p".repeat(32))
    const field = (await screen.findByRole("textbox", { name: "Descreva o que deve mudar" })) as HTMLTextAreaElement
    await waitFor(() => expect(field.value).toBe("Deixe só 3 etapas"))
  })

  it("\"Fechar\" descarta a proposta com erro", () => {
    open()
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }))
    expect(ai.discard).toHaveBeenCalledWith("p".repeat(32))
    expect(screen.queryByRole("textbox", { name: "Descreva o que deve mudar" })).toBeNull()
  })

  it("pronta continua com Aplicar e Descartar; gerando, com Cancelar", () => {
    ai.blockProposal = proposal({ status: "pronta", mensagem: null })
    const { unmount } = open()
    expect(screen.getByRole("button", { name: "Aplicar" })).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
    unmount()
    ai.blockProposal = proposal({ status: "gerando", mensagem: null })
    open()
    expect(screen.getByRole("status").textContent).toContain("IA trabalhando em")
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy()
  })
})
