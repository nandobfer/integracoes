/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { LEGAL_AI_READ_ONLY_MESSAGE, LegalAiProposalReview, LegalAiQuestion, LegalTermsCard } from "../../../src/integrations/termos/react"
import type { LegalAiQuestionDto, LegalAiSessionDto, LegalVersionDto } from "../../../src/integrations/termos"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

/** Redator de termos na tela (MON-13): botão, pergunta estruturada com "Não sei", revisão da proposta e o diálogo. */

const vigente: LegalVersionDto = { versao: 2, publicadoEm: "2026-11-20T12:00:00.000Z", publicadoPor: "u1", publicadoPorNome: "Ana", notas: "", termosDeUso: "# Termos v2", politicaPrivacidade: "# Privacidade v2" }
const overview = { vigente, historico: [{ versao: 2, publicadoEm: vigente.publicadoEm, publicadoPor: "u1", publicadoPorNome: "Ana", notas: "" }] }

const question: LegalAiQuestionDto = {
    id: "aaaaaaaaaaaaaaaa",
    tema: "cookies",
    pergunta: "O site usa cookies de análise?",
    contexto: "Cookies de análise exigem aviso.",
    tipo: "unica",
    opcoes: [
        { id: "sim", rotulo: "Sim", descricao: null },
        { id: "nao", rotulo: "Não", descricao: null },
        { id: "nao-sei", rotulo: "Não sei", descricao: "Fica como pendência no resumo" },
    ],
    textoLivre: { permitido: false, rotulo: null },
    retomaPerguntaId: null,
}

function session(over: Partial<LegalAiSessionDto> = {}): LegalAiSessionDto {
    return { id: "b".repeat(32), canal: "tela", status: "aguardando", versaoBase: 2, revisao: 0, mensagens: [{ id: "m1", papel: "agente", tipo: "pergunta", em: "2026-12-01T10:00:00.000Z", texto: null, pergunta: question, resposta: null }], perguntaPendente: question, proposta: null, erro: null, perguntasFeitas: 1, versaoPublicada: null, criadoEm: "2026-12-01T10:00:00.000Z", atualizadoEm: "2026-12-01T10:00:00.000Z", ...over }
}

let state: { disponivel: boolean; motivo: string | null; sessao: LegalAiSessionDto | null }
let post: ReturnType<typeof vi.fn>

function wrap(node: ReactNode) {
    const api = {
        get: vi.fn(async (url: string) => ({ data: { success: true, data: url.endsWith("/termos/ia") ? state : overview } })),
        post,
        patch: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api} slots={{ renderMarkdown: (text) => <article data-markdown>{text}</article> }}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
}

beforeEach(() => {
    state = { disponivel: true, motivo: null, sessao: null }
    post = vi.fn(async (url: string) => ({ data: { success: true, data: url.endsWith("/sessoes") ? session({ status: "pensando", perguntaPendente: null, mensagens: [] }) : session({ status: "pensando" }) } }))
})

describe("botão Construir com IA", () => {
    it("só aparece com a opção `ai`", async () => {
        render(wrap(<LegalTermsCard readOnly />))
        await waitFor(() => expect(screen.getByText(/Versão vigente: 2/)).toBeTruthy())
        expect(screen.queryByRole("button", { name: /Construir com IA/ })).toBeNull()
    })

    it("somente leitura: desabilitado com o motivo em texto ligado ao botão", async () => {
        render(wrap(<LegalTermsCard readOnly options={{ ai: true }} />))
        const button = await screen.findByRole("button", { name: /Construir com IA/ })
        expect((button as HTMLButtonElement).disabled).toBe(true)
        const reason = screen.getByText(LEGAL_AI_READ_ONLY_MESSAGE)
        expect(button.getAttribute("aria-describedby")).toBe(reason.id)
    })

    it("agente desligado: desabilitado com o motivo e onde configurar", async () => {
        state = { disponivel: false, motivo: "O Redator de termos está desligado em Integrações › Agentes.", sessao: null }
        render(wrap(<LegalTermsCard options={{ ai: true, MarkdownField: () => null }} />))
        await waitFor(() => expect(screen.getByText(/está desligado em Integrações › Agentes\. Configure em Integrações › Agentes\./)).toBeTruthy())
        expect((screen.getByRole("button", { name: /Construir com IA/ }) as HTMLButtonElement).disabled).toBe(true)
    })

    it("disponível: abre a conversa e Começar entrevista chama o servidor", async () => {
        render(wrap(<LegalTermsCard options={{ ai: true, MarkdownField: () => null }} />))
        const button = await screen.findByRole("button", { name: /Construir com IA/ })
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
        fireEvent.click(button)
        const dialog = await screen.findByRole("dialog")
        fireEvent.click(within(dialog).getByRole("button", { name: "Começar entrevista" }))
        await waitFor(() => expect(post).toHaveBeenCalledWith("/integrations/termos/ia/sessoes", { recomecar: false }))
        await waitFor(() => expect(within(dialog).getByText("O agente está preparando a próxima pergunta…")).toBeTruthy())
        expect(within(dialog).getByRole("button", { name: "Cancelar" })).toBeTruthy()
    })

    it("pergunta pendente na conversa: responder envia a escolha ao servidor", async () => {
        state = { disponivel: true, motivo: null, sessao: session() }
        render(wrap(<LegalTermsCard options={{ ai: true, MarkdownField: () => null }} />))
        const button = await screen.findByRole("button", { name: /Construir com IA/ })
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
        fireEvent.click(button)
        const dialog = await screen.findByRole("dialog")
        fireEvent.click(await within(dialog).findByLabelText("Sim"))
        fireEvent.click(within(dialog).getByRole("button", { name: "Responder" }))
        await waitFor(() => expect(post).toHaveBeenCalledWith(`/integrations/termos/ia/sessoes/${"b".repeat(32)}/respostas`, { perguntaId: question.id, opcoes: ["sim"], texto: "" }))
    })

    it("erro: mostra o motivo e Tentar de novo repete o turno", async () => {
        state = { disponivel: true, motivo: null, sessao: session({ status: "erro", erro: "O agente respondeu fora do formato duas vezes: x", perguntaPendente: null }) }
        render(wrap(<LegalTermsCard options={{ ai: true, MarkdownField: () => null }} />))
        const button = await screen.findByRole("button", { name: /Construir com IA/ })
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
        fireEvent.click(button)
        const dialog = await screen.findByRole("dialog")
        expect(within(dialog).getByRole("alert").textContent).toContain("fora do formato duas vezes")
        fireEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }))
        await waitFor(() => expect(post).toHaveBeenCalledWith(`/integrations/termos/ia/sessoes/${"b".repeat(32)}/tentar-de-novo`, {}))
    })
})

describe("pergunta estruturada", () => {
    it("escolha única: Responder começa desabilitado com o motivo; \"Não sei\" é exclusivo; Ctrl+Enter envia", () => {
        const onSubmit = vi.fn()
        render(wrap(<LegalAiQuestion question={question} onSubmit={onSubmit} />))
        const group = screen.getByRole("group", { name: /O site usa cookies de análise\?/ })
        const submit = within(group).getByRole("button", { name: "Responder" }) as HTMLButtonElement
        expect(submit.disabled).toBe(true)
        expect(within(group).getByText("Escolha uma opção ou \"Não sei\".")).toBeTruthy()
        const sim = within(group).getByLabelText("Sim") as HTMLInputElement
        expect(sim.type).toBe("radio")
        fireEvent.click(sim)
        expect(submit.disabled).toBe(false)
        const dontKnow = within(group).getByLabelText(/Não sei/) as HTMLInputElement
        fireEvent.click(dontKnow)
        expect(dontKnow.checked).toBe(true)
        expect(sim.checked).toBe(false)
        fireEvent.click(sim)
        expect(dontKnow.checked).toBe(false)
        fireEvent.click(dontKnow)
        fireEvent.keyDown(sim, { key: "Enter", ctrlKey: true })
        expect(onSubmit).toHaveBeenCalledWith({ opcoes: ["nao-sei"], texto: "" })
    })

    it("múltipla escolha: caixas de seleção e texto livre", () => {
        const onSubmit = vi.fn()
        const multiple: LegalAiQuestionDto = { ...question, tipo: "multipla", textoLivre: { permitido: true, rotulo: "Outro (descreva)" } }
        render(wrap(<LegalAiQuestion question={multiple} onSubmit={onSubmit} />))
        const sim = screen.getByLabelText("Sim") as HTMLInputElement
        expect(sim.type).toBe("checkbox")
        fireEvent.click(sim)
        fireEvent.click(screen.getByLabelText("Não"))
        fireEvent.change(screen.getByLabelText("Outro (descreva)"), { target: { value: "Hotjar" } })
        fireEvent.click(screen.getByRole("button", { name: "Responder" }))
        expect(onSubmit).toHaveBeenCalledWith({ opcoes: ["sim", "nao"], texto: "Hotjar" })
    })
})

describe("revisão da proposta", () => {
    const proposal = (pendencias: NonNullable<LegalAiSessionDto["proposta"]>["pendencias"]) =>
        session({ status: "proposta", revisao: 1, perguntaPendente: null, proposta: { termosDeUso: "# Termos novos", politicaPrivacidade: "# Privacidade nova", resumo: ["Cookies declarados"], pendencias, igualVigente: false, publicavel: pendencias.length === 0, motivo: pendencias.length ? "Resolva a pendência antes de publicar." : null } })
    const handlers = () => ({ onAnswerPendencies: vi.fn(), onAdjust: vi.fn(), onDiscard: vi.fn(), onPublish: vi.fn() })

    it("compara lado a lado a vigente e a proposta", () => {
        const { container } = render(wrap(<LegalAiProposalReview session={proposal([])} vigente={vigente} {...handlers()} />))
        expect(screen.getByRole("region", { name: "Vigente (v2)" })).toBeTruthy()
        expect(screen.getByRole("region", { name: "Proposta" })).toBeTruthy()
        expect([...container.querySelectorAll("[data-markdown]")].map((node) => node.textContent)).toEqual(["# Termos v2", "# Termos novos"])
        expect(screen.getByText("Cookies declarados")).toBeTruthy()
    })

    it("pendência: Publicar desabilitado com o motivo visível; responder pela pergunta de origem e atualizar a proposta", () => {
        const on = handlers()
        render(wrap(<LegalAiProposalReview session={proposal([{ id: question.id, tema: "cookies", descricao: question.pergunta, origem: "nao-sei", perguntaId: question.id }])} vigente={vigente} {...on} />))
        const publish = screen.getByRole("button", { name: "Publicar nova versão" }) as HTMLButtonElement
        expect(publish.disabled).toBe(true)
        expect(document.getElementById(publish.getAttribute("aria-describedby")!)!.textContent).toBe("Resolva a pendência antes de publicar.")
        fireEvent.click(screen.getByRole("button", { name: `Responder: ${question.pergunta}` }))
        fireEvent.click(screen.getByLabelText("Sim"))
        fireEvent.click(screen.getByRole("button", { name: "Guardar resposta" }))
        fireEvent.click(screen.getByRole("button", { name: /Atualizar proposta \(1 resposta\)/ }))
        expect(on.onAnswerPendencies).toHaveBeenCalledWith([{ pendenciaId: question.id, opcoes: ["sim"], texto: "" }])
        expect(on.onPublish).not.toHaveBeenCalled()
    })

    it("sem pendência: Publicar e Descartar pedem confirmação", async () => {
        const on = handlers()
        render(wrap(<LegalAiProposalReview session={proposal([])} vigente={vigente} {...on} />))
        fireEvent.click(screen.getByRole("button", { name: "Publicar nova versão" }))
        const confirm = await screen.findByRole("alertdialog")
        expect(within(confirm).getByText(/aceitar a versão 3/)).toBeTruthy()
        fireEvent.click(within(confirm).getByRole("button", { name: "Publicar" }))
        expect(on.onPublish).toHaveBeenCalledWith("Cookies declarados")
        await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
        fireEvent.click(screen.getByRole("button", { name: "Descartar" }))
        const discard = await screen.findByRole("alertdialog")
        expect(within(discard).getByText("Nenhuma versão é publicada.", { exact: false })).toBeTruthy()
        fireEvent.click(within(discard).getByRole("button", { name: "Descartar" }))
        expect(on.onDiscard).toHaveBeenCalled()
    })
})
