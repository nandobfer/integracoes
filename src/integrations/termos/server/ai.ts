import { randomBytes } from "node:crypto"
import type { ZodError } from "zod"
import { integrationDebugChannel } from "../../../core/definition"
import { runtime, type IntegrationsActor } from "../../../server/runtime"
import { DomainError, recordAudit } from "../../../server/services"
import { AI_AGENT_SETTINGS_DEFAULTS, aiAgentSettingsSchema, type AiAgentSettings, type AiAgentSettingsDto } from "../../ia/agents/index"
import { parseJsonAnswer, runAgentText } from "../../ia/agents/generate"
import {
    LEGAL_AI_AGENT,
    LEGAL_AI_CANCELLED_MESSAGE,
    LEGAL_AI_CHANGED_EVENT,
    LEGAL_AI_DONT_KNOW,
    LEGAL_AI_DONT_KNOW_ID,
    LEGAL_AI_INTERRUPTED_MESSAGE,
    LEGAL_AI_MAX_QUESTIONS,
    LEGAL_AI_OPEN_STATUSES,
    LEGAL_AI_REVISION_MESSAGE,
    LEGAL_AI_SESSION_ID_PATTERN,
    LEGAL_AI_TOPIC_LABELS,
    LEGAL_AI_UNCHANGED_MESSAGE,
    TERMOS_INTEGRATION_ID,
    legalAiActionSchema,
    legalAiAnswerSchema,
    legalAiPendingAnswersSchema,
    legalAiProposalInputSchema,
    legalAiPublishBlock,
    type LegalAiAction,
    type LegalAiAnswerDto,
    type LegalAiChannel,
    type LegalAiMessageDto,
    type LegalAiPendingDto,
    type LegalAiProposalInput,
    type LegalAiQuestionDto,
    type LegalAiSessionDto,
    type LegalAiStateDto,
    type LegalAiStatus,
    type LegalOverviewDto,
} from "../index"
import { LEGAL_AI_INSTRUCTIONS_VERSION, legalAiAnswerFormat, legalAiInstructions } from "../ai-instructions"
import { getLegalOverview, publishLegalVersion, termosLog, termosOptions } from "./versions"

/**
 * Redator de termos (SOMENTE servidor, MON-13): a entrevista da tela (uma pergunta por turno, "Não sei" sempre
 * presente), a proposta dos dois textos com o resumo e as pendências, e a publicação pela versão imutável de sempre.
 * Sem fila nem worker: cada turno roda numa promessa do próprio processo (cancelável, com teto de tempo), com o estado
 * em `legal_ai_sessions` e o aviso `legal-ai-changed` (payload `{ sessaoId }`) no canal da integração.
 *
 * Decisões do dono (01/12/2026): pendência bloqueia a publicação (tela, rotas e MCP); uma pergunta por turno; o MCP
 * não conversa com este agente (só propõe pelo guia da entrevista, canal `mcp`).
 */

// ── Armazenamento e opções ────────────────────────────────────────────────────

export interface StoredLegalAiMessage extends Omit<LegalAiMessageDto, "em"> {
    em: Date
}

export interface StoredLegalAiProposal {
    termosDeUso: string
    politicaPrivacidade: string
    resumo: string[]
    pendencias: LegalAiPendingDto[]
    igualVigente: boolean
}

export interface StoredLegalAiSession {
    id: string
    /** Quem conversa: a conta ou `token:<id>`. Só ele vê a sessão. */
    dono: string
    canal: LegalAiChannel
    status: LegalAiStatus
    /** Vigente quando a proposta foi gerada (publicar exige que continue vigente). */
    versaoBase: number
    /** Sobe a cada proposta nova (publicar exige a mesma). */
    revisao: number
    mensagens: StoredLegalAiMessage[]
    perguntaPendente: LegalAiQuestionDto | null
    proposta: StoredLegalAiProposal | null
    erro: string | null
    perguntasFeitas: number
    versaoPublicada: number | null
    /** Turno em andamento (CAS das gravações do turno) e desde quando. */
    turnoId: string | null
    rodandoDesde: Date | null
    instrucoesVersao: number
    criadoEm: Date
    atualizadoEm: Date
}

export interface LegalAiUpdateGuard {
    status?: readonly LegalAiStatus[]
    turnoId?: string | null
    revisao?: number
}

export interface LegalAiStore {
    create(session: StoredLegalAiSession): Promise<void>
    get(id: string): Promise<StoredLegalAiSession | null>
    /** Sessão aberta (pensando, aguardando, proposta ou erro) de quem conversa, no canal. */
    findOpen(dono: string, canal: LegalAiChannel): Promise<StoredLegalAiSession | null>
    /** Grava só se a sessão ainda casar com a guarda (`false` = mudou no meio). */
    update(id: string, patch: Partial<StoredLegalAiSession>, guard?: LegalAiUpdateGuard): Promise<boolean>
    /** Sessões em "pensando" (reconciliação depois de um reinício). */
    listRunning(): Promise<StoredLegalAiSession[]>
}

export interface LegalAiGenerateInput {
    settings: AiAgentSettings
    instructions: string
    prompt: string
    signal: AbortSignal
    subject: string
}
export type LegalAiGenerate = (input: LegalAiGenerateInput) => Promise<string>

export interface LegalAiOptions {
    store: LegalAiStore
    loadSettings(): Promise<{ settings: AiAgentSettings; isDefault: boolean }>
    saveSettings?(settings: AiAgentSettings, actorId: string): Promise<void>
    /** Fatos fixos do app para o agente (ex.: nome do app e endereço público). Nunca dados que o app não garante. */
    contexto?: string
    /** Testes injetam o modelo. Padrão: corrente de modelos do core de IA. */
    generate?: LegalAiGenerate
    /** Teto técnico de um turno (padrão 5 min) e a folga para fechar o turno se o motor ignorar o abort (10 s). */
    turnTimeoutMs?: number
    abortGraceMs?: number
    /** Folga para considerar órfão um "pensando" sem turno vivo neste processo (padrão 30 s). */
    staleAfterMs?: number
    /** Entidade da auditoria das propostas (padrão `TermosProposta`). */
    auditEntity?: string
}

const TURN_TIMEOUT_MS = 5 * 60_000
const ABORT_GRACE_MS = 10_000
const STALE_AFTER_MS = 30_000
const HISTORY_IN_PROMPT = 10

function ai(): LegalAiOptions {
    const options = termosOptions().ai
    if (!options) throw new DomainError(501, "O Redator de termos não está configurado neste app.", "AI_DISABLED")
    return options
}

const hex = (bytes: number) => randomBytes(bytes).toString("hex")

const defaultGenerate: LegalAiGenerate = (input) =>
    runAgentText({ agentKey: LEGAL_AI_AGENT.key, settings: input.settings, instructions: input.instructions, prompt: input.prompt, signal: input.signal, subject: input.subject, title: "Termos e privacidade" })

async function notify(sessaoId: string): Promise<void> {
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(TERMOS_INTEGRATION_ID), LEGAL_AI_CHANGED_EVENT, { sessaoId })
    } catch (error) {
        termosLog().warn({ err: error instanceof Error ? error.message : String(error) }, "[termos] Falha ao avisar a sessão do Redator em tempo real")
    }
}

// ── Configuração e disponibilidade ────────────────────────────────────────────

/** Configuração pelo core de IA da biblioteca (`ai_feature_settings`, auditada como `FeatureIA`). */
export function termosAiCoreSettings(): Pick<LegalAiOptions, "loadSettings" | "saveSettings"> {
    return {
        async loadSettings() {
            const { loadAgentSettings } = await import("../../ia/agents/server")
            const loaded = await loadAgentSettings(LEGAL_AI_AGENT.key, aiAgentSettingsSchema, AI_AGENT_SETTINGS_DEFAULTS)
            return { settings: loaded.settings, isDefault: loaded.isDefault }
        },
        async saveSettings(settings, actorId) {
            const { loadAgentSettings, persistAgentSettings } = await import("../../ia/agents/server")
            const before = await loadAgentSettings(LEGAL_AI_AGENT.key, aiAgentSettingsSchema, AI_AGENT_SETTINGS_DEFAULTS)
            await persistAgentSettings(LEGAL_AI_AGENT.key, settings, actorId, before)
        },
    }
}

/** Pode usar o Redator agora? (ligado, com provedor e modelo). Sem `ai` configurado, o motivo diz isso. */
export async function legalAiAvailability(): Promise<AiAgentSettingsDto> {
    const options = termosOptions().ai
    if (!options) return { settings: AI_AGENT_SETTINGS_DEFAULTS, isDefault: true, disponivel: false, motivo: "O Redator de termos não está configurado neste app." }
    const loaded = await options.loadSettings()
    if (!loaded.settings.enabled) return { ...loaded, disponivel: false, motivo: `O ${LEGAL_AI_AGENT.label} está desligado em Integrações › Agentes.` }
    if (!loaded.settings.provider || !loaded.settings.model) return { ...loaded, disponivel: false, motivo: `Escolha o provedor e o modelo do ${LEGAL_AI_AGENT.label} em Integrações › Agentes.` }
    return { ...loaded, disponivel: true, motivo: null }
}

async function requireAvailable(): Promise<AiAgentSettings> {
    const availability = await legalAiAvailability()
    if (!availability.disponivel) throw new DomainError(409, availability.motivo ?? "O Redator de termos não está disponível.", "AI_UNAVAILABLE")
    return availability.settings
}

export async function saveLegalAiSettings(input: unknown, actor: IntegrationsActor): Promise<AiAgentSettingsDto> {
    const options = ai()
    if (!options.saveSettings) throw new DomainError(501, "A configuração do agente não pode ser salva aqui.", "AI_SETTINGS_READONLY")
    const parsed = aiAgentSettingsSchema.safeParse(input)
    if (!parsed.success) throw new DomainError(422, issueMessage(parsed.error), "VALIDATION_ERROR", parsed.error.issues.slice(0, 10))
    await options.saveSettings(parsed.data, actor.id)
    return legalAiAvailability()
}

/** Disponibilidade do Redator para o teste do hub "Agentes" (lida na hora). */
export function termosAiAgentChecks() {
    return async () => {
        const options = termosOptions().ai
        if (!options) return []
        const { agentCheck } = await import("../../ia/agents/check")
        const { settings } = await options.loadSettings()
        return [await agentCheck(settings, LEGAL_AI_AGENT.label)]
    }
}

// ── Pergunta, resposta e pendências ───────────────────────────────────────────

function issueMessage(error: ZodError): string {
    const issue = error.issues[0]
    if (!issue) return "Formato inválido"
    return issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message
}

const isDontKnowOption = (option: { id: string; rotulo: string }) => option.id === LEGAL_AI_DONT_KNOW_ID || /^n[aã]o\s+sei\b/i.test(option.rotulo.trim())

function questionsOf(session: Pick<StoredLegalAiSession, "mensagens">): Map<string, LegalAiQuestionDto> {
    const map = new Map<string, LegalAiQuestionDto>()
    for (const message of session.mensagens) if (message.pergunta) map.set(message.pergunta.id, message.pergunta)
    return map
}

/** Pergunta de origem (segue `retomaPerguntaId` até a primeira). */
function rootOf(questions: Map<string, LegalAiQuestionDto>, id: string): string {
    let current = id
    for (let guard = 0; guard < 50; guard++) {
        const retoma = questions.get(current)?.retomaPerguntaId
        if (!retoma || !questions.has(retoma)) return current
        current = retoma
    }
    return current
}

/**
 * Normaliza a pergunta do agente: id novo, "Não sei" do modelo removido e o nosso acrescentado por último (inclusive
 * em "texto"), 2 a 8 alternativas nas de escolha e `retomaPerguntaId` só para uma pergunta que existe.
 * @throws {string} o motivo (vai para a rodada de correção)
 */
export function normalizeLegalAiQuestion(raw: Extract<LegalAiAction, { acao: "perguntar" }>["pergunta"], session: Pick<StoredLegalAiSession, "mensagens">): LegalAiQuestionDto {
    const options = raw.opcoes.filter((option) => !isDontKnowOption(option))
    if (raw.tipo !== "texto") {
        if (options.length < 2 || options.length > 8) throw "Uma pergunta de escolha precisa de 2 a 8 alternativas (sem contar \"Não sei\")."
        if (new Set(options.map((option) => option.id)).size !== options.length) throw "As alternativas precisam de ids diferentes."
    }
    const questions = questionsOf(session)
    const retoma = raw.retomaPerguntaId && questions.has(raw.retomaPerguntaId) ? rootOf(questions, raw.retomaPerguntaId) : null
    const choices = raw.tipo === "texto" ? [] : options.map((option) => ({ id: option.id, rotulo: option.rotulo, descricao: option.descricao ?? null }))
    return {
        id: hex(8),
        tema: raw.tema,
        pergunta: raw.pergunta,
        contexto: raw.contexto,
        tipo: raw.tipo,
        opcoes: [...choices, { id: LEGAL_AI_DONT_KNOW.id, rotulo: LEGAL_AI_DONT_KNOW.rotulo, descricao: LEGAL_AI_DONT_KNOW.descricao }],
        textoLivre: raw.tipo === "texto" ? { permitido: true, rotulo: raw.textoLivre.rotulo ?? null } : { permitido: raw.textoLivre.permitido, rotulo: raw.textoLivre.permitido ? (raw.textoLivre.rotulo ?? "Outro (descreva)") : null },
        retomaPerguntaId: retoma,
    }
}

/** Confere a resposta contra a pergunta ("Não sei" exclusivo; única, múltipla e texto). @throws {DomainError} 400 */
export function validateLegalAiAnswer(question: LegalAiQuestionDto, input: { opcoes: readonly string[]; texto: string }): LegalAiAnswerDto {
    const chosen = [...new Set(input.opcoes)]
    const texto = input.texto.trim()
    const known = new Map(question.opcoes.map((option) => [option.id, option.rotulo]))
    if (chosen.some((id) => !known.has(id))) throw new DomainError(400, "Opção inválida para esta pergunta.", "VALIDATION_ERROR")
    const fail = (message: string): never => {
        throw new DomainError(400, message, "VALIDATION_ERROR")
    }
    if (chosen.includes(LEGAL_AI_DONT_KNOW_ID)) {
        if (chosen.length > 1 || texto) fail("\"Não sei\" não pode ser combinado com outra resposta.")
        return { perguntaId: question.id, opcoes: [LEGAL_AI_DONT_KNOW_ID], rotulos: [LEGAL_AI_DONT_KNOW.rotulo], texto: "", naoSei: true }
    }
    if (texto && !question.textoLivre.permitido) fail("Esta pergunta não aceita texto livre.")
    if (question.tipo === "texto") {
        if (chosen.length) fail("Esta pergunta é de texto: escreva a resposta ou escolha \"Não sei\".")
        if (!texto) fail("Escreva a resposta ou escolha \"Não sei\".")
    } else if (question.tipo === "unica") {
        if (chosen.length > 1) fail("Escolha só uma opção.")
        if (!chosen.length && !texto) fail("Escolha uma opção.")
    } else if (!chosen.length && !texto) {
        fail("Escolha pelo menos uma opção.")
    }
    return { perguntaId: question.id, opcoes: chosen, rotulos: chosen.map((id) => known.get(id)!), texto, naoSei: false }
}

/** Pendências de "Não sei" ainda abertas: a última resposta à pergunta de origem (ou às re-perguntas dela) é "Não sei". */
export function dontKnowPendencies(session: Pick<StoredLegalAiSession, "mensagens">): LegalAiPendingDto[] {
    const questions = questionsOf(session)
    const last = new Map<string, boolean>()
    for (const message of session.mensagens) {
        if (message.tipo !== "resposta" || !message.resposta) continue
        if (!questions.has(message.resposta.perguntaId)) continue
        last.set(rootOf(questions, message.resposta.perguntaId), message.resposta.naoSei)
    }
    return [...last.entries()]
        .filter(([, naoSei]) => naoSei)
        .map(([root]) => {
            const question = questions.get(root)!
            return { id: root, tema: question.tema, descricao: question.pergunta, origem: "nao-sei" as const, perguntaId: root }
        })
}

function proposalOf(input: Pick<LegalAiProposalInput, "termosDeUso" | "politicaPrivacidade" | "resumo"> & { pendencias: { tema: LegalAiPendingDto["tema"]; descricao: string }[] }, session: Pick<StoredLegalAiSession, "mensagens">, overview: LegalOverviewDto): StoredLegalAiProposal {
    const fromDontKnow = dontKnowPendencies(session)
    const declared = input.pendencias
        .filter((item, index, all) => all.findIndex((other) => other.descricao === item.descricao) === index)
        .map((item) => ({ id: hex(8), tema: item.tema, descricao: item.descricao, origem: "agente" as const, perguntaId: null }))
    const vigente = overview.vigente
    const termosDeUso = input.termosDeUso.trim()
    const politicaPrivacidade = input.politicaPrivacidade.trim()
    return {
        termosDeUso,
        politicaPrivacidade,
        resumo: input.resumo.map((item) => item.trim()).filter(Boolean),
        pendencias: [...fromDontKnow, ...declared],
        igualVigente: Boolean(vigente) && vigente!.termosDeUso === termosDeUso && vigente!.politicaPrivacidade === politicaPrivacidade,
    }
}

// ── DTO ───────────────────────────────────────────────────────────────────────

export function toLegalAiSessionDto(session: StoredLegalAiSession): LegalAiSessionDto {
    const proposta = session.proposta
    return {
        id: session.id,
        canal: session.canal,
        status: session.status,
        versaoBase: session.versaoBase,
        revisao: session.revisao,
        mensagens: session.mensagens.map((message) => ({ ...message, em: new Date(message.em).toISOString() })),
        perguntaPendente: session.perguntaPendente,
        proposta: proposta ? { ...proposta, publicavel: !legalAiPublishBlock({ status: session.status, pendencias: proposta.pendencias, igualVigente: proposta.igualVigente }), motivo: legalAiPublishBlock({ status: session.status, pendencias: proposta.pendencias, igualVigente: proposta.igualVigente }) } : null,
        erro: session.erro,
        perguntasFeitas: session.perguntasFeitas,
        versaoPublicada: session.versaoPublicada,
        criadoEm: new Date(session.criadoEm).toISOString(),
        atualizadoEm: new Date(session.atualizadoEm).toISOString(),
    }
}

// ── Turno do agente ───────────────────────────────────────────────────────────

const running = new Map<string, { turnoId: string; controller: AbortController; cancelled: boolean }>()

/** Há turno vivo neste processo? (testes) */
export function legalAiTurnRunning(sessaoId: string): boolean {
    return running.has(sessaoId)
}

function message(papel: StoredLegalAiMessage["papel"], tipo: StoredLegalAiMessage["tipo"], fields: Partial<Pick<StoredLegalAiMessage, "texto" | "pergunta" | "resposta">> = {}): StoredLegalAiMessage {
    return { id: hex(8), papel, tipo, em: new Date(), texto: fields.texto ?? null, pergunta: fields.pergunta ?? null, resposta: fields.resposta ?? null }
}

function transcript(session: StoredLegalAiSession): string {
    const questions = questionsOf(session)
    const lines: string[] = []
    for (const item of session.mensagens) {
        if (item.tipo === "pergunta" && item.pergunta) {
            const question = item.pergunta
            const options = question.opcoes.filter((option) => option.id !== LEGAL_AI_DONT_KNOW_ID).map((option) => `${option.id}=${option.rotulo}`)
            lines.push(`- Pergunta ${question.id} [${question.tema}${question.retomaPerguntaId ? `, retoma ${question.retomaPerguntaId}` : ""}] (${question.tipo}): ${question.pergunta}${options.length ? ` | alternativas: ${options.join("; ")}` : ""}`)
        } else if (item.tipo === "resposta" && item.resposta) {
            const answer = item.resposta
            const about = questions.get(answer.perguntaId)
            const value = answer.naoSei ? "NÃO SEI (pendência)" : [answer.rotulos.join(", "), answer.texto].filter(Boolean).join(" — ")
            lines.push(`  Resposta a ${answer.perguntaId}${about ? "" : " (pergunta antiga)"}: ${value}`)
        } else if (item.tipo === "comentario" && item.texto) {
            lines.push(`- Você comentou: ${item.texto}`)
        } else if (item.tipo === "ajuste" && item.texto) {
            lines.push(`- A pessoa pediu: ${item.texto}`)
        } else if (item.tipo === "proposta") {
            lines.push(`- Você propôs uma versão (resumo: ${item.texto ?? ""})`)
        }
    }
    return lines.length ? lines.join("\n") : "(a entrevista ainda não começou)"
}

function buildPrompt(session: StoredLegalAiSession, overview: LegalOverviewDto): string {
    const vigente = overview.vigente
    const forced = session.perguntasFeitas >= LEGAL_AI_MAX_QUESTIONS
    const lastUser = [...session.mensagens].reverse().find((item) => item.papel === "usuario")
    const pending = dontKnowPendencies(session)
    const next = forced
        ? `Você já fez ${session.perguntasFeitas} perguntas (o máximo é ${LEGAL_AI_MAX_QUESTIONS}): proponha agora, com o que não se sabe nas pendências.`
        : lastUser?.tipo === "ajuste" && session.proposta
          ? "A pessoa pediu um ajuste (ou respondeu pendências) na sua proposta: faça uma pergunta se precisar ou proponha de novo já com o ajuste."
          : "Faça a próxima pergunta ou, se já tem o suficiente para todos os temas, proponha."
    return [
        vigente ? `# Versão vigente: ${vigente.versao}` : "# Versão vigente: nenhuma versão publicada ainda (escreva do zero, só com o que a pessoa responder).",
        ...(vigente ? ["## Termos de uso (vigente)", vigente.termosDeUso, "## Política de privacidade (vigente)", vigente.politicaPrivacidade] : []),
        "",
        "# Histórico de versões",
        overview.historico.length ? overview.historico.slice(0, HISTORY_IN_PROMPT).map((item) => `- v${item.versao} em ${item.publicadoEm.slice(0, 10)}${item.notas ? `: ${item.notas}` : ""}`).join("\n") : "(nenhuma)",
        "",
        "# Entrevista até agora",
        transcript(session),
        "",
        "# Pendências de \"Não sei\" em aberto",
        pending.length ? pending.map((item) => `- ${item.perguntaId} [${LEGAL_AI_TOPIC_LABELS[item.tema]}]: ${item.descricao}`).join("\n") : "(nenhuma)",
        ...(session.proposta ? ["", "# Sua última proposta (resumo)", session.proposta.resumo.map((item) => `- ${item}`).join("\n")] : []),
        "",
        "# O que fazer agora",
        `Perguntas feitas: ${session.perguntasFeitas} de ${LEGAL_AI_MAX_QUESTIONS}.`,
        next,
    ].join("\n")
}

type TurnOutcome = { kind: "pergunta"; question: LegalAiQuestionDto; comentario: string | null } | { kind: "proposta"; proposal: StoredLegalAiProposal; versaoBase: number }

/** Lê e confere a ação do agente. @throws {string} o motivo da recusa */
function readAction(text: string, session: StoredLegalAiSession, overview: LegalOverviewDto): TurnOutcome {
    let raw: unknown
    try {
        raw = parseJsonAnswer(text)
    } catch {
        throw "A resposta não é um objeto JSON."
    }
    const parsed = legalAiActionSchema.safeParse(raw)
    if (!parsed.success) throw issueMessage(parsed.error)
    const action = parsed.data
    if (action.acao === "perguntar") {
        if (session.perguntasFeitas >= LEGAL_AI_MAX_QUESTIONS) throw `Você já fez ${LEGAL_AI_MAX_QUESTIONS} perguntas: proponha agora.`
        return { kind: "pergunta", question: normalizeLegalAiQuestion(action.pergunta, session), comentario: action.comentario?.trim() || null }
    }
    return { kind: "proposta", proposal: proposalOf(action, session, overview), versaoBase: overview.vigente?.versao ?? 0 }
}

async function decide(session: StoredLegalAiSession, signal: AbortSignal): Promise<TurnOutcome> {
    const settings = await requireAvailable()
    const options = ai()
    const overview = await getLegalOverview(HISTORY_IN_PROMPT)
    const instructions = [legalAiInstructions(), options.contexto ? `# Sobre o app\n${options.contexto}` : "", settings.instrucoes.trim() ? `# Instruções extras do dono\n${settings.instrucoes.trim()}` : "", legalAiAnswerFormat()].filter(Boolean).join("\n\n")
    const prompt = buildPrompt(session, overview)
    const generate = options.generate ?? defaultGenerate
    const subject = `Sessão ${session.id}`
    const first = await generate({ settings, instructions, prompt, signal, subject })
    try {
        return readAction(first, session, overview)
    } catch (reason) {
        if (typeof reason !== "string") throw reason
        termosLog().info({ sessaoId: session.id, motivo: reason }, "[termos] Resposta do Redator recusada; rodada de correção")
        const repair = [prompt, "", "# Sua resposta anterior foi recusada", `Motivo: ${reason}`, "Responda de novo, só com o objeto JSON válido no formato pedido."].join("\n")
        const second = await generate({ settings, instructions, prompt: repair, signal, subject })
        try {
            return readAction(second, session, overview)
        } catch (again) {
            if (typeof again !== "string") throw again
            throw new DomainError(502, `O agente respondeu fora do formato duas vezes: ${again}`, "AI_INVALID_ANSWER")
        }
    }
}

function graceAfterAbort(signal: AbortSignal, ms: number): Promise<never> {
    return new Promise((_, reject) => {
        signal.addEventListener("abort", () => setTimeout(() => reject(new Error("abortado")), ms), { once: true })
    })
}

async function runTurn(sessaoId: string, turnoId: string): Promise<void> {
    const options = ai()
    const controller = new AbortController()
    const entry = { turnoId, controller, cancelled: false }
    running.set(sessaoId, entry)
    const timeoutMs = options.turnTimeoutMs ?? TURN_TIMEOUT_MS
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const session = await options.store.get(sessaoId)
        if (!session || session.turnoId !== turnoId) return
        const outcome = await Promise.race([decide(session, controller.signal), graceAfterAbort(controller.signal, options.abortGraceMs ?? ABORT_GRACE_MS)])
        if (controller.signal.aborted) throw new Error("abortado")
        const fresh = (await options.store.get(sessaoId)) ?? session
        const now = new Date()
        if (outcome.kind === "pergunta") {
            const added = [...(outcome.comentario ? [message("agente", "comentario", { texto: outcome.comentario })] : []), message("agente", "pergunta", { pergunta: outcome.question })]
            await options.store.update(sessaoId, { status: "aguardando", perguntaPendente: outcome.question, mensagens: [...fresh.mensagens, ...added], perguntasFeitas: fresh.perguntasFeitas + 1, erro: null, turnoId: null, rodandoDesde: null, atualizadoEm: now }, { turnoId })
        } else {
            const added = message("agente", "proposta", { texto: outcome.proposal.resumo.join(" · ") })
            await options.store.update(sessaoId, { status: "proposta", proposta: outcome.proposal, versaoBase: outcome.versaoBase, revisao: fresh.revisao + 1, perguntaPendente: null, mensagens: [...fresh.mensagens, added], erro: null, turnoId: null, rodandoDesde: null, atualizadoEm: now }, { turnoId })
        }
    } catch (error) {
        const reason = entry.cancelled
            ? LEGAL_AI_CANCELLED_MESSAGE
            : controller.signal.aborted
              ? `O agente demorou mais de ${Math.round(timeoutMs / 60_000) || 1} min para responder. Tente de novo.`
              : error instanceof DomainError
                ? error.message
                : "Não foi possível falar com o agente agora. Tente de novo."
        if (!(error instanceof DomainError) && !controller.signal.aborted) termosLog().error({ sessaoId, err: error instanceof Error ? error.message : String(error) }, "[termos] Falha no turno do Redator")
        const failed = await options.store.get(sessaoId)
        await options.store.update(sessaoId, { status: "erro", erro: reason, mensagens: [...(failed?.mensagens ?? []), message("sistema", "erro", { texto: reason })], turnoId: null, rodandoDesde: null, atualizadoEm: new Date() }, { turnoId })
    } finally {
        clearTimeout(timer)
        if (running.get(sessaoId)?.turnoId === turnoId) running.delete(sessaoId)
        await notify(sessaoId)
    }
}

/** Marca o turno novo (só se a sessão ainda casar com a guarda) e o dispara sem esperar. */
async function beginTurn(session: StoredLegalAiSession, patch: Partial<StoredLegalAiSession>, guard: LegalAiUpdateGuard): Promise<StoredLegalAiSession> {
    const turnoId = hex(8)
    const next: Partial<StoredLegalAiSession> = { ...patch, status: "pensando", turnoId, rodandoDesde: new Date(), erro: null, atualizadoEm: new Date() }
    if (!(await ai().store.update(session.id, next, guard))) throw new DomainError(409, "A conversa mudou enquanto você respondia. Confira o estado atual.", "LEGAL_AI_CHANGED")
    void runTurn(session.id, turnoId)
    await notify(session.id)
    return { ...session, ...next }
}

/** Waiter dos testes: espera o turno vivo da sessão terminar. */
export async function waitLegalAiIdle(sessaoId: string, timeoutMs = 2000): Promise<void> {
    const started = Date.now()
    while (running.has(sessaoId) && Date.now() - started < timeoutMs) await new Promise((resolve) => setTimeout(resolve, 5))
}

// ── Reconciliação ─────────────────────────────────────────────────────────────

function isOrphan(session: StoredLegalAiSession, now: Date): boolean {
    if (session.status !== "pensando") return false
    if (running.get(session.id)?.turnoId === session.turnoId) return false
    const since = session.rodandoDesde ? new Date(session.rodandoDesde).getTime() : 0
    return now.getTime() - since > (termosOptions().ai?.staleAfterMs ?? STALE_AFTER_MS)
}

async function reconcile(session: StoredLegalAiSession, now: Date): Promise<StoredLegalAiSession> {
    if (!isOrphan(session, now)) return session
    const patch: Partial<StoredLegalAiSession> = { status: "erro", erro: LEGAL_AI_INTERRUPTED_MESSAGE, mensagens: [...session.mensagens, message("sistema", "erro", { texto: LEGAL_AI_INTERRUPTED_MESSAGE })], turnoId: null, rodandoDesde: null, atualizadoEm: now }
    if (!(await ai().store.update(session.id, patch, { status: ["pensando"], turnoId: session.turnoId }))) return (await ai().store.get(session.id)) ?? session
    termosLog().warn({ sessaoId: session.id }, "[termos] Turno do Redator interrompido (sem processo vivo); sessão marcada com erro")
    await notify(session.id)
    return { ...session, ...patch }
}

/** Gancho do agendador: sessões em "pensando" sem turno vivo há mais que a folga viram erro acionável. */
export async function reconcileLegalAiSessions(now: Date = new Date()): Promise<string[]> {
    const options = termosOptions().ai
    if (!options) return []
    const fixed: string[] = []
    for (const session of await options.store.listRunning()) {
        if (!isOrphan(session, now)) continue
        const after = await reconcile(session, now)
        if (after.status === "erro") fixed.push(session.id)
    }
    return fixed
}

// ── Operações (tela e MCP) ────────────────────────────────────────────────────

/** Sessão de quem pede, no canal (404 para qualquer outra pessoa ou canal), já reconciliada. */
export async function ownLegalAiSession(actor: IntegrationsActor, id: string, canal: LegalAiChannel): Promise<StoredLegalAiSession> {
    if (!LEGAL_AI_SESSION_ID_PATTERN.test(id)) throw new DomainError(404, "Conversa não encontrada.", "NOT_FOUND")
    const session = await ai().store.get(id)
    if (!session || session.dono !== actor.id || session.canal !== canal) throw new DomainError(404, "Conversa não encontrada.", "NOT_FOUND")
    return reconcile(session, new Date())
}

function requireStatus(session: StoredLegalAiSession, allowed: readonly LegalAiStatus[], message: string): void {
    if (!allowed.includes(session.status)) throw new DomainError(409, message, "LEGAL_AI_WRONG_STATE")
}

/** Botão e diálogo: disponibilidade e a conversa aberta (canal tela) de quem pede. */
export async function getLegalAiState(actor: IntegrationsActor): Promise<LegalAiStateDto> {
    const availability = await legalAiAvailability()
    const options = termosOptions().ai
    const open = options ? await options.store.findOpen(actor.id, "tela") : null
    const sessao = open ? await reconcile(open, new Date()) : null
    return { disponivel: availability.disponivel, motivo: availability.motivo, sessao: sessao ? toLegalAiSessionDto(sessao) : null }
}

async function auditProposal(actor: IntegrationsActor, session: StoredLegalAiSession, acao: "CRIAR" | "ATUALIZAR" | "DESCARTAR", proposal: StoredLegalAiProposal | null): Promise<void> {
    await recordAudit({
        userId: actor.id,
        entidade: ai().auditEntity ?? "TermosProposta",
        entidadeId: session.id,
        acao,
        depois: { canal: session.canal, revisao: session.revisao, pendencias: proposal?.pendencias.length ?? 0, ...(proposal ? { tamanhoTermos: proposal.termosDeUso.length, tamanhoPrivacidade: proposal.politicaPrivacidade.length } : {}) },
    })
}

async function closeSession(actor: IntegrationsActor, session: StoredLegalAiSession): Promise<void> {
    const live = running.get(session.id)
    if (live) {
        live.cancelled = true
        live.controller.abort()
    }
    await ai().store.update(session.id, { status: "descartada", turnoId: null, rodandoDesde: null, perguntaPendente: null, atualizadoEm: new Date() }, { status: LEGAL_AI_OPEN_STATUSES })
    await auditProposal(actor, session, "DESCARTAR", session.proposta)
    termosLog().info({ sessaoId: session.id, by: actor.id, canal: session.canal }, "[termos] Proposta do Redator descartada")
    await notify(session.id)
}

/** Começa a entrevista (ou devolve a aberta). `recomecar` descarta a aberta e começa outra. */
export async function startLegalAiSession(actor: IntegrationsActor, input: { recomecar?: boolean } = {}): Promise<LegalAiSessionDto> {
    await requireAvailable()
    const options = ai()
    const open = await options.store.findOpen(actor.id, "tela")
    if (open && !input.recomecar) return toLegalAiSessionDto(await reconcile(open, new Date()))
    if (open) await closeSession(actor, open)
    const overview = await getLegalOverview(1)
    const now = new Date()
    const session: StoredLegalAiSession = {
        id: hex(16),
        dono: actor.id,
        canal: "tela",
        status: "aguardando",
        versaoBase: overview.vigente?.versao ?? 0,
        revisao: 0,
        mensagens: [],
        perguntaPendente: null,
        proposta: null,
        erro: null,
        perguntasFeitas: 0,
        versaoPublicada: null,
        turnoId: null,
        rodandoDesde: null,
        instrucoesVersao: LEGAL_AI_INSTRUCTIONS_VERSION,
        criadoEm: now,
        atualizadoEm: now,
    }
    await options.store.create(session)
    termosLog().info({ sessaoId: session.id, by: actor.id }, "[termos] Entrevista do Redator iniciada")
    return toLegalAiSessionDto(await beginTurn(session, {}, { status: ["aguardando"] }))
}

/** Responde a pergunta pendente e dispara o próximo turno. */
export async function answerLegalAiQuestion(actor: IntegrationsActor, id: string, input: unknown): Promise<LegalAiSessionDto> {
    const parsed = legalAiAnswerSchema.safeParse(input)
    if (!parsed.success) throw new DomainError(400, issueMessage(parsed.error), "VALIDATION_ERROR")
    const session = await ownLegalAiSession(actor, id, "tela")
    requireStatus(session, ["aguardando"], "Não há pergunta esperando resposta.")
    const question = session.perguntaPendente
    if (!question || question.id !== parsed.data.perguntaId) throw new DomainError(400, "Esta pergunta não é a que está esperando resposta.", "LEGAL_AI_QUESTION_MISMATCH")
    await requireAvailable()
    const answer = validateLegalAiAnswer(question, parsed.data)
    const mensagens = [...session.mensagens, message("usuario", "resposta", { resposta: answer })]
    return toLegalAiSessionDto(await beginTurn(session, { mensagens, perguntaPendente: null }, { status: ["aguardando"], turnoId: null }))
}

/** Responde pendências da proposta (as de "Não sei" pela pergunta de origem; as do agente, por texto) e pede outra proposta. */
export async function answerLegalAiPendencies(actor: IntegrationsActor, id: string, input: unknown): Promise<LegalAiSessionDto> {
    const parsed = legalAiPendingAnswersSchema.safeParse(input)
    if (!parsed.success) throw new DomainError(400, issueMessage(parsed.error), "VALIDATION_ERROR")
    const session = await ownLegalAiSession(actor, id, "tela")
    requireStatus(session, ["proposta"], "Não há proposta com pendências para responder.")
    await requireAvailable()
    const pending = new Map((session.proposta?.pendencias ?? []).map((item) => [item.id, item]))
    const questions = questionsOf(session)
    const added: StoredLegalAiMessage[] = []
    for (const reply of parsed.data.respostas) {
        const item = pending.get(reply.pendenciaId)
        if (!item) throw new DomainError(400, "Pendência não encontrada nesta proposta.", "VALIDATION_ERROR")
        if (item.origem === "nao-sei" && item.perguntaId && questions.has(item.perguntaId)) {
            added.push(message("usuario", "resposta", { resposta: validateLegalAiAnswer(questions.get(item.perguntaId)!, reply) }))
        } else {
            const texto = reply.texto.trim()
            if (!texto) throw new DomainError(400, `Escreva a resposta da pendência "${item.descricao}".`, "VALIDATION_ERROR")
            added.push(message("usuario", "ajuste", { texto: `Sobre a pendência "${item.descricao}": ${texto}` }))
        }
    }
    return toLegalAiSessionDto(await beginTurn(session, { mensagens: [...session.mensagens, ...added] }, { status: ["proposta"], revisao: session.revisao }))
}

/** "Pedir ajuste" na proposta. */
export async function adjustLegalAiProposal(actor: IntegrationsActor, id: string, input: { pedido: string }): Promise<LegalAiSessionDto> {
    const session = await ownLegalAiSession(actor, id, "tela")
    requireStatus(session, ["proposta"], "Não há proposta para ajustar.")
    await requireAvailable()
    return toLegalAiSessionDto(await beginTurn(session, { mensagens: [...session.mensagens, message("usuario", "ajuste", { texto: input.pedido.trim() })] }, { status: ["proposta"], revisao: session.revisao }))
}

/** Cancela o turno em andamento: a conversa fica com erro acionável ("Tentar de novo"). */
export async function cancelLegalAiTurn(actor: IntegrationsActor, id: string): Promise<LegalAiSessionDto> {
    const session = await ownLegalAiSession(actor, id, "tela")
    requireStatus(session, ["pensando"], "Não há pedido em andamento para cancelar.")
    const live = running.get(session.id)
    if (live && live.turnoId === session.turnoId) {
        live.cancelled = true
        live.controller.abort()
    }
    const patch: Partial<StoredLegalAiSession> = { status: "erro", erro: LEGAL_AI_CANCELLED_MESSAGE, mensagens: [...session.mensagens, message("sistema", "erro", { texto: LEGAL_AI_CANCELLED_MESSAGE })], turnoId: null, rodandoDesde: null, atualizadoEm: new Date() }
    await ai().store.update(session.id, patch, { status: ["pensando"], turnoId: session.turnoId })
    await notify(session.id)
    return toLegalAiSessionDto((await ai().store.get(session.id)) ?? { ...session, ...patch })
}

/** Repete o turno depois de um erro (o que fazer sai da própria conversa). */
export async function retryLegalAiTurn(actor: IntegrationsActor, id: string): Promise<LegalAiSessionDto> {
    const session = await ownLegalAiSession(actor, id, "tela")
    requireStatus(session, ["erro"], "Não há erro para tentar de novo.")
    await requireAvailable()
    return toLegalAiSessionDto(await beginTurn(session, {}, { status: ["erro"] }))
}

/**
 * Publica a proposta (ação explícita de quem conversa; o agente nunca publica). Exige, nesta ordem: proposta pronta, a
 * mesma revisão, nenhuma pendência, texto diferente da vigente e a vigente ainda ser a base (409 sem gravar nada).
 */
export async function publishLegalAiSession(actor: IntegrationsActor, id: string, input: { revisao: number; notas: string }, canal: LegalAiChannel): Promise<{ versao: number; sessao: LegalAiSessionDto }> {
    const session = await ownLegalAiSession(actor, id, canal)
    requireStatus(session, ["proposta"], "Não há proposta pronta para publicar.")
    const proposal = session.proposta!
    if (session.revisao !== input.revisao) throw new DomainError(409, LEGAL_AI_REVISION_MESSAGE, "LEGAL_AI_REVISION")
    const block = legalAiPublishBlock({ status: session.status, pendencias: proposal.pendencias, igualVigente: proposal.igualVigente })
    if (proposal.pendencias.length > 0) throw new DomainError(409, block!, "LEGAL_AI_PENDING")
    if (proposal.igualVigente) throw new DomainError(400, LEGAL_AI_UNCHANGED_MESSAGE, "LEGAL_UNCHANGED")
    const { versao } = await publishLegalVersion({ termosDeUso: proposal.termosDeUso, politicaPrivacidade: proposal.politicaPrivacidade, notas: input.notas.trim() }, actor.id, { expectedCurrent: session.versaoBase, audit: { origem: "agente", canal, sessaoId: session.id } })
    await ai().store.update(session.id, { status: "publicada", versaoPublicada: versao, perguntaPendente: null, atualizadoEm: new Date() }, { status: ["proposta"], revisao: session.revisao })
    await notify(session.id)
    const after = (await ai().store.get(session.id)) ?? session
    return { versao, sessao: toLegalAiSessionDto(after) }
}

/** Descarta a conversa e a proposta: nenhuma versão é gravada. */
export async function discardLegalAiSession(actor: IntegrationsActor, id: string, canal: LegalAiChannel): Promise<{ descartada: true }> {
    const session = await ownLegalAiSession(actor, id, canal)
    requireStatus(session, LEGAL_AI_OPEN_STATUSES, "Esta conversa já foi encerrada.")
    await closeSession(actor, session)
    return { descartada: true }
}

/**
 * Proposta de uma IA externa pelo MCP (canal `mcp`, sem o agente interno): grava (ou substitui) a proposta aberta da
 * credencial, com `revisao + 1` e a vigente de agora como base. Pendências declaradas bloqueiam a publicação.
 */
export async function proposeLegalAiExternally(actor: IntegrationsActor, input: unknown): Promise<LegalAiSessionDto> {
    const parsed = legalAiProposalInputSchema.safeParse(input)
    if (!parsed.success) throw new DomainError(400, issueMessage(parsed.error), "VALIDATION_ERROR")
    const options = ai()
    const overview = await getLegalOverview(1)
    const existing = await options.store.findOpen(actor.id, "mcp")
    const now = new Date()
    const base: StoredLegalAiSession = existing ?? {
        id: hex(16),
        dono: actor.id,
        canal: "mcp",
        status: "proposta",
        versaoBase: 0,
        revisao: 0,
        mensagens: [],
        perguntaPendente: null,
        proposta: null,
        erro: null,
        perguntasFeitas: 0,
        versaoPublicada: null,
        turnoId: null,
        rodandoDesde: null,
        instrucoesVersao: LEGAL_AI_INSTRUCTIONS_VERSION,
        criadoEm: now,
        atualizadoEm: now,
    }
    const proposal = proposalOf(parsed.data, { mensagens: [] }, overview)
    const next: StoredLegalAiSession = { ...base, status: "proposta", proposta: proposal, versaoBase: overview.vigente?.versao ?? 0, revisao: base.revisao + 1, mensagens: [...base.mensagens, message("agente", "proposta", { texto: proposal.resumo.join(" · ") })].slice(-50), erro: null, atualizadoEm: now }
    if (existing) {
        if (!(await options.store.update(existing.id, next, { revisao: existing.revisao, status: LEGAL_AI_OPEN_STATUSES }))) throw new DomainError(409, "A proposta mudou ao mesmo tempo. Leia de novo e proponha outra vez.", "LEGAL_AI_CHANGED")
    } else {
        await options.store.create(next)
    }
    await auditProposal(actor, next, existing ? "ATUALIZAR" : "CRIAR", proposal)
    termosLog().info({ sessaoId: next.id, by: actor.id, revisao: next.revisao, pendencias: proposal.pendencias.length }, "[termos] Proposta recebida pelo MCP")
    await notify(next.id)
    return toLegalAiSessionDto(next)
}

/** Conversa aberta da credencial no canal MCP (ou `null`). */
export async function openLegalAiExternalSession(actor: IntegrationsActor): Promise<LegalAiSessionDto | null> {
    const open = await termosOptions().ai?.store.findOpen(actor.id, "mcp")
    return open ? toLegalAiSessionDto(open) : null
}

/** Para a tela de aprovação humana do MCP (leitura de confiança no servidor, sem checar o dono). */
export async function getLegalAiSessionForApproval(id: string): Promise<LegalAiSessionDto | null> {
    if (!LEGAL_AI_SESSION_ID_PATTERN.test(id)) return null
    const session = await termosOptions().ai?.store.get(id)
    return session ? toLegalAiSessionDto(session) : null
}
