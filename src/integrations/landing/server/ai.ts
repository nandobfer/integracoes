import { createHash, randomUUID } from "node:crypto"
import type { IntegrationsActor } from "../../../server/runtime"
import { DomainError, recordAudit } from "../../../server/services"
import { moduleLogger } from "../../shared/module-log"
import { createLandingBlock } from "../document/factory"
import { LANDING_SLOT_TYPE, type LandingBlock, type LandingDocument } from "../document/definition"
import { applyLandingOps, invertLandingOp, type LandingOp } from "../document/ops"
import { blockAllowedIn, blockLabel, findBlock, findSection, sectionLabel } from "../document/rules"
import { firstIssueMessage, landingDocumentSchemas } from "../document/schema"
import {
    LANDING_AI_AGENT_DEFAULTS,
    LANDING_AI_AGENTS,
    LANDING_EDITOR_EVENTS,
    landingAiAgentSettingsSchema,
    type LandingAiAgentKind,
    type LandingAiAgentSettings,
    type LandingAiConversationMessage,
    type LandingAiMotionProposal,
    type LandingAiProposalDto,
    type LandingAiProposalItem,
    type LandingAiProposalStatus,
} from "../editor-contract"
import { assertModelReadsFiles, blockAnswerSchema, blockDesignerInstructions, blockDesignerPrompt, blockDesignerRepairPrompt, defaultLandingAiGenerate, pageAnswerSchema, pageDesignerInstructions, pageDesignerPrompt, parseJsonAnswer, type LandingAiFile, type LandingAiGenerate } from "./ai-generate"
import { appendLandingHistory, getLandingDraft, patchLandingDraft, publishEditorEvent, type LandingEditorDeps } from "./editor"
import { activeLocks, isLockExpired, lockedMessage, lockExpiry } from "./locks"
import { LANDING_LOCK_HEARTBEAT_MS } from "../editor-contract"
import { sanitizeSlotHtml, slotRefusalMessage } from "./sanitize"

/**
 * Agentes de IA do editor da Landing Page (SOMENTE servidor). Sem fila nem worker: cada pedido roda numa promessa no
 * próprio processo (cancelável), com o estado gravado (`landing_ai_proposals`) e avisos em tempo real.
 *
 * - Designer de bloco: trava o elemento (motivo "ia"), gera, valida (mesmo id, tipo igual ou slot, schema e
 *   sanitizador) e deixa a proposta para "Aplicar" ou "Descartar".
 * - Designer da página: planeja (alterar/criar/remover), espera os elementos ficarem livres, trava todos e delega cada
 *   um ao Designer de bloco (até 3 ao mesmo tempo). Blocos já gerados pela IA só entram com aceite individual.
 * - Aplicar recalcula tudo sobre o rascunho ATUAL (não sobre a prévia guardada) e passa pela mesma gravação do editor.
 */

export interface StoredLandingAiProposal extends Omit<LandingAiProposalDto, "porNome" | "criadoEm" | "atualizadoEm"> {
    criadoEm: Date
    atualizadoEm: Date
    anexos: string[]
    /** Retrato de cada bloco no momento de aplicar (para "Desfazer proposta"). */
    aplicado: { blocoId: string; antes: LandingBlock | null; depois: LandingBlock | null; posicao: { secaoId: string; indice: number } | null }[]
    /** Movimento aplicado (página e seções): a operação que desfaz e o valor que ficou. */
    movimentoAplicado?: { desfazer: LandingOp; depois: unknown }[]
}

const PAGE_MOTION_KEYS = ["ativo", "rolagemSuave"] as const
const SECTION_MOTION_KEYS = ["gatilho", "sequencia", "intervalo", "detalhes"] as const

/** Operações do movimento proposto (só os campos conhecidos). */
function motionOps(motion: LandingAiMotionProposal | null | undefined): LandingOp[] {
    if (!motion) return []
    const ops: LandingOp[] = []
    for (const key of PAGE_MOTION_KEYS) if (motion.pagina && key in motion.pagina) ops.push({ op: "set-motion", alvo: "pagina", campo: key, valor: motion.pagina[key] ?? null })
    for (const entry of motion.secoes) for (const key of SECTION_MOTION_KEYS) if (key in entry.movimento) ops.push({ op: "set-motion", alvo: "secao", id: entry.secaoId, campo: key, valor: entry.movimento[key] ?? null })
    return ops
}

const motionValue = (doc: LandingDocument, op: LandingOp): unknown => {
    if (op.op !== "set-motion") return undefined
    const holder = op.alvo === "pagina" ? doc.movimento : op.alvo === "secao" ? findSection(doc, op.id ?? "")?.section.movimento : findBlock(doc, op.id ?? "")?.block.movimento
    return (holder as Record<string, unknown> | undefined)?.[op.campo] ?? null
}

/**
 * Movimento do plano do Designer da página: só seções que existem e campos conhecidos, conferido contra o schema (com o
 * catálogo do kit). Fora das regras, fica de fora com o motivo.
 */
function planMotion(deps: LandingEditorDeps, doc: LandingDocument, raw: { pagina?: Record<string, unknown> | null; secoes?: { secaoId: string; movimento: Record<string, unknown> }[] } | null | undefined): { movimento: LandingAiMotionProposal | null; aviso: string | null } {
    const model = deps.editor.model
    if (!raw || !model.movimentos) return { movimento: null, aviso: null }
    const pick = <K extends string>(value: Record<string, unknown> | null | undefined, keys: readonly K[]) => (value ? (Object.fromEntries(keys.filter((key) => key in value).map((key) => [key, value[key]])) as Partial<Record<K, unknown>>) : {})
    const pagina = pick(raw.pagina, PAGE_MOTION_KEYS)
    const secoes = (raw.secoes ?? [])
        .map((entry) => {
            const found = findSection(doc, entry.secaoId)
            return found ? { secaoId: entry.secaoId, rotulo: sectionLabelOf(deps, found.section), movimento: pick(entry.movimento, SECTION_MOTION_KEYS) } : null
        })
        .filter((entry): entry is LandingAiMotionProposal["secoes"][number] => Boolean(entry && Object.keys(entry.movimento).length))
    const movimento: LandingAiMotionProposal = { pagina: Object.keys(pagina).length ? pagina : null, secoes }
    const ops = motionOps(movimento)
    if (!ops.length) return { movimento: null, aviso: null }
    try {
        const parsed = landingDocumentSchemas(model).document.safeParse(applyLandingOps(doc, ops))
        if (!parsed.success) return { movimento: null, aviso: `O movimento proposto ficou de fora: ${firstIssueMessage(parsed.error)}` }
    } catch {
        return { movimento: null, aviso: "O movimento proposto ficou de fora: ele não cabe na página." }
    }
    return { movimento, aviso: null }
}

const sectionLabelOf = (deps: LandingEditorDeps, section: Parameters<typeof sectionLabel>[1]) => sectionLabel(deps.editor.model, section)

export interface LandingAiStore {
    create(proposal: StoredLandingAiProposal): Promise<void>
    get(id: string): Promise<StoredLandingAiProposal | null>
    update(id: string, patch: Partial<StoredLandingAiProposal>): Promise<void>
    /** Propostas abertas de uma sessão (as que ainda podem ser aplicadas, descartadas ou desfeitas). */
    listOpen(): Promise<StoredLandingAiProposal[]>
    getConversation(por: string): Promise<LandingAiConversationMessage[]>
    appendConversation(por: string, messages: LandingAiConversationMessage[]): Promise<void>
}

export interface LandingAiOptions {
    store: LandingAiStore
    /** Configuração salva do agente (core de agentes do app). */
    loadSettings(kind: LandingAiAgentKind): Promise<{ settings: LandingAiAgentSettings; isDefault: boolean }>
    saveSettings?(kind: LandingAiAgentKind, settings: LandingAiAgentSettings, actorId: string): Promise<void>
    /** Sobre a marca (tom, o que não prometer...), acrescentado às instruções dos dois agentes. */
    contexto?: string
    /** Geração (padrão: core de IA da biblioteca). */
    generate?: LandingAiGenerate
    /** Lê um anexo enviado (`landing_files`). */
    readFile?(id: string): Promise<LandingAiFile | null>
    /** Espera entre conferências das travas (padrão 2 s). */
    waitMs?: number
    /** Intervalo do sinal das travas da IA enquanto o servidor trabalha (padrão 10 s). */
    lockHeartbeatMs?: number
}

const FINAL: LandingAiProposalStatus[] = ["aplicada", "descartada", "cancelada", "desfeita", "erro"]
const WORKING: LandingAiProposalStatus[] = ["planejando", "aguardando", "gerando"]
export const LANDING_AI_INTERRUPTED_MESSAGE = "A geração foi interrompida (o servidor reiniciou ou a conexão caiu). Tente de novo."
const CONCURRENCY = 3
const running = new Map<string, AbortController>()

/** Pedidos de fora do navegador (MCP): o servidor mantém o sinal das travas enquanto houver interação recente. */
export interface LandingAiRequestOptions {
    /** Renova o sinal das travas da proposta (inclusive pronta) enquanto `touchLandingProposal` for chamado dentro deste prazo. */
    keepAliveMs?: number
}

const keepAlives = new Map<string, { timer: ReturnType<typeof setInterval>; touchedAt: number; ttl: number }>()

function stopKeepAlive(id: string): void {
    const entry = keepAlives.get(id)
    if (!entry) return
    clearInterval(entry.timer)
    keepAlives.delete(id)
}

/**
 * Mantém o sinal das travas de uma proposta pedida por um cliente sem navegador (MCP): para ao aplicar, descartar,
 * desfazer, num estado final ou quando passa `ttl` sem `touchLandingProposal`. Só em memória: num reinício, as travas
 * vencem em 30 s e o agendador descarta a proposta.
 */
function startKeepAlive(deps: LandingEditorDeps, id: string, ttl: number): void {
    const locks = deps.editor.locks
    if (!locks || !(ttl > 0)) return
    stopKeepAlive(id)
    const entry = {
        touchedAt: Date.now(),
        ttl,
        timer: setInterval(() => {
            void (async () => {
                if (Date.now() - entry.touchedAt > entry.ttl) return stopKeepAlive(id)
                const proposal = await ai(deps).store.get(id).catch(() => null)
                if (!proposal || FINAL.includes(proposal.status)) return stopKeepAlive(id)
                await locks.heartbeatProposal(id, new Date()).catch(() => undefined)
            })()
        }, ai(deps).lockHeartbeatMs ?? LANDING_LOCK_HEARTBEAT_MS),
    }
    ;(entry.timer as { unref?: () => void }).unref?.()
    keepAlives.set(id, entry)
}

/** Interação do cliente sem navegador com a proposta: renova o prazo do `keepAliveMs`. `false` = a proposta não é mantida. */
export function touchLandingProposal(id: string): boolean {
    const entry = keepAlives.get(id)
    if (!entry) return false
    entry.touchedAt = Date.now()
    return true
}

const log = (deps: LandingEditorDeps) => moduleLogger({ module: "landing" }, deps.logger)

function ai(deps: LandingEditorDeps): LandingAiOptions {
    if (!deps.editor.ai) throw new DomainError(501, "Os agentes de IA da página de apresentação não estão configurados.", "AI_DISABLED")
    return deps.editor.ai
}

const hashBlock = (block: LandingBlock | null | undefined) => (block ? createHash("sha256").update(JSON.stringify(block)).digest("hex") : "")

export async function toProposalDto(deps: LandingEditorDeps, proposal: StoredLandingAiProposal): Promise<LandingAiProposalDto> {
    const names = await deps.names([proposal.por])
    const { anexos: _anexos, aplicado: _aplicado, movimentoAplicado: _movimento, ...rest } = proposal
    return { ...rest, porNome: names.get(proposal.por) ?? null, criadoEm: proposal.criadoEm.toISOString(), atualizadoEm: proposal.atualizadoEm.toISOString() }
}

const CLOSED: LandingAiProposalStatus[] = ["aplicada", "descartada", "cancelada", "desfeita"]

async function update(deps: LandingEditorDeps, id: string, patch: Partial<StoredLandingAiProposal>): Promise<void> {
    // Trabalho em andamento não reabre uma proposta já encerrada (ex.: cancelada enquanto esperava as travas).
    if (patch.status && !CLOSED.includes(patch.status) && patch.status !== "erro") {
        const current = await ai(deps).store.get(id)
        if (current && CLOSED.includes(current.status)) return
    }
    await ai(deps).store.update(id, { ...patch, atualizadoEm: new Date() })
    await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.ai, { id, status: patch.status ?? null })
}

// ── Configuração dos agentes ─────────────────────────────────────────────────

export async function landingAiAvailability(deps: LandingEditorDeps, kind: LandingAiAgentKind): Promise<{ settings: LandingAiAgentSettings; disponivel: boolean; motivo: string | null; isDefault: boolean }> {
    const loaded = deps.editor.ai ? await deps.editor.ai.loadSettings(kind) : { settings: LANDING_AI_AGENT_DEFAULTS, isDefault: true }
    const label = LANDING_AI_AGENTS[kind].label
    if (!deps.editor.ai) return { ...loaded, disponivel: false, motivo: "Os agentes de IA não estão configurados neste app." }
    if (!loaded.settings.enabled) return { ...loaded, disponivel: false, motivo: `O ${label} está desligado em Integrações › Agentes.` }
    if (!loaded.settings.provider || !loaded.settings.model) return { ...loaded, disponivel: false, motivo: `Escolha o provedor e o modelo do ${label} em Integrações › Agentes.` }
    return { ...loaded, disponivel: true, motivo: null }
}

export async function saveLandingAiSettings(deps: LandingEditorDeps, kind: LandingAiAgentKind, input: unknown, actor: IntegrationsActor): Promise<void> {
    const options = ai(deps)
    if (!options.saveSettings) throw new DomainError(501, "A configuração dos agentes não pode ser salva aqui.", "AI_SETTINGS_READONLY")
    const parsed = landingAiAgentSettingsSchema.safeParse(input)
    if (!parsed.success) throw new DomainError(422, firstIssueMessage(parsed.error), "VALIDATION_ERROR", parsed.error.issues.slice(0, 10))
    await options.saveSettings(kind, parsed.data, actor.id)
}

// ── Anexos ────────────────────────────────────────────────────────────────────

async function loadFiles(deps: LandingEditorDeps, ids: readonly string[]): Promise<{ binary: LandingAiFile[]; text: { nome: string; texto: string }[] }> {
    const options = ai(deps)
    const binary: LandingAiFile[] = []
    const text: { nome: string; texto: string }[] = []
    for (const id of ids) {
        const file = await options.readFile?.(id)
        if (!file) throw new DomainError(404, "Um dos anexos não existe mais. Envie de novo.", "AI_FILE_NOT_FOUND")
        if (file.tipo.startsWith("text/")) text.push({ nome: file.nome, texto: new TextDecoder().decode(file.data).slice(0, 200_000) })
        else binary.push(file)
    }
    return { binary, text }
}

// ── Designer de bloco ─────────────────────────────────────────────────────────

/** Chaves de topo que a IA pode mudar num bloco (`id` e `origem` são do editor; o resto da resposta é ignorado). */
const DESIGNED_BLOCK_KEYS = ["tipo", "conteudo", "estilo", "espacamento", "colunas", "movimento"] as const

/** Recusas da validação que valem uma rodada de correção do agente (a recusa explicada pela IA não entra). */
const REPAIRABLE = new Set(["AI_INVALID_ANSWER", "AI_TYPE_CHANGED", "AI_NOT_ALLOWED", "AI_INVALID_BLOCK", "AI_SLOT_REFUSED"])

/**
 * Valida a resposta do Designer de bloco: mesmo id, tipo igual (ou slot), schema e sanitizador. Só as chaves de topo de
 * um bloco são lidas da resposta: uma chave a mais (ex.: `secao`, copiada do contexto do pedido) fica de fora, com log;
 * o conteúdo continua passando pelo schema estrito.
 */
export function validateDesignedBlock(deps: LandingEditorDeps, doc: LandingDocument, current: LandingBlock, answer: unknown): { block: LandingBlock } | { recusa: string; alternativa: string | null } {
    const parsed = blockAnswerSchema.safeParse(answer)
    if (!parsed.success) throw new DomainError(502, "A IA não devolveu uma resposta no formato esperado. Tente de novo.", "AI_INVALID_ANSWER")
    if ("recusa" in parsed.data) return { recusa: parsed.data.recusa, alternativa: parsed.data.alternativa ?? null }
    const raw = parsed.data.bloco
    const known = new Set<string>([...DESIGNED_BLOCK_KEYS, "id", "origem"])
    const ignored = Object.keys(raw).filter((key) => !known.has(key))
    if (ignored.length) log(deps).info({ bloco: current.id, ignoradas: ignored }, "[landing] Chaves fora do bloco ignoradas na resposta do Designer de bloco")
    const picked = Object.fromEntries(DESIGNED_BLOCK_KEYS.filter((key) => key in raw).map((key) => [key, raw[key]]))
    const proposed = { ...current, ...picked, id: current.id, origem: "ia" } as LandingBlock
    if (proposed.tipo !== current.tipo && proposed.tipo !== LANDING_SLOT_TYPE) throw new DomainError(422, "A IA tentou trocar o tipo do elemento; a proposta foi recusada. Tente reformular o pedido.", "AI_TYPE_CHANGED")
    const found = findBlock(doc, current.id)
    if (found && !blockAllowedIn(deps.editor.model, found.section.tipo, proposed.tipo) && proposed.tipo !== current.tipo) throw new DomainError(422, "O elemento proposto não cabe nesta seção.", "AI_NOT_ALLOWED")
    const schema = landingDocumentSchemas(deps.editor.model).block.safeParse(proposed)
    if (!schema.success) throw new DomainError(422, `A proposta da IA não passou nas regras do editor: ${firstIssueMessage(schema.error)}`, "AI_INVALID_BLOCK")
    if (schema.data.tipo === LANDING_SLOT_TYPE) {
        const refusal = slotRefusalMessage(sanitizeSlotHtml(String(schema.data.conteudo.html ?? "")))
        if (refusal) throw new DomainError(422, `A proposta da IA tinha código não permitido: ${refusal}`, "AI_SLOT_REFUSED")
    }
    return { block: schema.data }
}

/**
 * Gera e valida o bloco. Se a validação recusar a resposta (formato, tipo, schema ou sanitizador), o agente recebe o
 * motivo e a própria resposta e tem UMA rodada para corrigir; recusando de novo, o erro sobe com a frase do motivo.
 */
async function designBlock(deps: LandingEditorDeps, input: { doc: LandingDocument; block: LandingBlock; pedido: string; files: { binary: LandingAiFile[]; text: { nome: string; texto: string }[] }; signal: AbortSignal; subject: string }) {
    const options = ai(deps)
    const { settings } = await options.loadSettings("bloco")
    const generate = options.generate ?? defaultLandingAiGenerate
    const base = {
        agentKey: LANDING_AI_AGENTS.bloco.key,
        settings,
        instructions: blockDesignerInstructions(settings.instrucoes, options.contexto ?? null),
        files: input.files.binary,
        signal: input.signal,
        subject: input.subject,
    }
    const prompt = blockDesignerPrompt({ model: deps.editor.model, doc: input.doc, block: input.block, pedido: input.pedido, textFiles: input.files.text })
    const text = await generate({ ...base, prompt })
    try {
        return validateDesignedBlock(deps, input.doc, input.block, parseJsonAnswer(text))
    } catch (error) {
        if (!(error instanceof DomainError) || !error.code || !REPAIRABLE.has(error.code) || input.signal.aborted) throw error
        log(deps).info({ bloco: input.block.id, code: error.code }, "[landing] Resposta do Designer de bloco recusada; pedindo a correção")
        const retry = await generate({ ...base, prompt: blockDesignerRepairPrompt(prompt, text, error.message) })
        return validateDesignedBlock(deps, input.doc, input.block, parseJsonAnswer(retry))
    }
}

/**
 * Trava todos os elementos para a IA, ou nenhum: só substitui trava VENCIDA (mesmo prazo das pessoas). Se outra sessão
 * pegou algum elemento entre a conferência e a trava, desfaz as que já pegou e devolve `false` (volta a esperar): a
 * trava ATIVA que a própria sessão já tinha num desses elementos volta (com o sinal renovado), e as demais são soltas
 * (uma trava própria já vencida, antes ou durante a aquisição, não volta).
 */
async function lockForAi(deps: LandingEditorDeps, blockIds: string[], proposal: StoredLandingAiProposal): Promise<boolean> {
    const store = deps.editor.locks
    if (!store) return true
    const now = new Date()
    // Travas da própria sessão que a IA vai assumir (ex.: o elemento selecionado por quem pediu): voltam se falhar.
    const previous = new Map((await store.list()).filter((lock) => blockIds.includes(lock.blocoId) && lock.clientId === proposal.clientId && lock.propostaId !== proposal.id && !isLockExpired(lock, now)).map((lock) => [lock.blocoId, { blocoId: lock.blocoId, dono: lock.dono, clientId: lock.clientId, motivo: lock.motivo, sinalEm: lock.sinalEm, interacaoEm: lock.interacaoEm, propostaId: lock.propostaId ?? null }]))
    const taken: string[] = []
    for (const blocoId of blockIds) {
        const ok = await store.acquire({ blocoId, dono: proposal.por, clientId: proposal.clientId, motivo: "ia", sinalEm: now, interacaoEm: now, propostaId: proposal.id }, lockExpiry(now))
        if (!ok) {
            for (const done of taken) {
                const before = previous.get(done)
                // Volta com os mesmos dados e o sinal renovado agora (ativa, não uma proteção já vencida).
                const at = new Date()
                // Confere de novo agora: a trava pode ter vencido enquanto a aquisição dos outros elementos demorava.
                if (before && !isLockExpired(before, at)) await store.acquire({ ...before, sinalEm: at, interacaoEm: at }, lockExpiry(at))
                else await store.release(done, proposal.clientId, true)
            }
            if (taken.length) await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: taken })
            return false
        }
        taken.push(blocoId)
    }
    if (taken.length) await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: taken })
    return true
}

async function unlockAi(deps: LandingEditorDeps, proposal: Pick<StoredLandingAiProposal, "id" | "clientId" | "itens">): Promise<void> {
    const store = deps.editor.locks
    if (!store) return
    const mine = (await store.list()).filter((lock) => lock.propostaId === proposal.id)
    for (const lock of mine) await store.release(lock.blocoId, lock.clientId, true)
    if (mine.length) await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: mine.map((lock) => lock.blocoId) })
}

/** Outras sessões ocupando os blocos (nome de quem está). */
async function busyBlocks(deps: LandingEditorDeps, doc: LandingDocument, blockIds: string[], clientId: string) {
    const locks = (await activeLocks(deps)).filter((lock) => lock.clientId !== clientId && blockIds.includes(lock.blocoId))
    const names = await deps.names(locks.map((lock) => lock.dono))
    return locks.map((lock) => ({ blocoId: lock.blocoId, rotulo: blockLabel(deps.editor.model, doc, lock.blocoId), nome: names.get(lock.dono) ?? null }))
}

/**
 * Roda o trabalho da proposta no próprio processo. Enquanto planeja, espera ou gera, o servidor renova o sinal das
 * travas da proposta (a geração pode passar dos 30 s do prazo); pronta, quem mantém é o sinal do navegador de quem pediu.
 */
function start(deps: LandingEditorDeps, proposal: StoredLandingAiProposal, work: (signal: AbortSignal) => Promise<void>): void {
    const controller = new AbortController()
    running.set(proposal.id, controller)
    const locks = deps.editor.locks
    const beat = locks ? setInterval(() => void locks.heartbeatProposal(proposal.id, new Date()).catch(() => undefined), ai(deps).lockHeartbeatMs ?? LANDING_LOCK_HEARTBEAT_MS) : null
    void work(controller.signal)
        .catch(async (error: unknown) => {
            if (controller.signal.aborted) return
            const message = error instanceof DomainError ? error.message : "A IA não conseguiu concluir o pedido. Tente de novo."
            log(deps).warn({ err: error, proposta: proposal.id }, "[landing] Falha no agente de IA")
            await failProposal(deps, proposal, message, "falhou")
        })
        .finally(() => {
            if (beat) clearInterval(beat)
            running.delete(proposal.id)
        })
}

const agentLabel = (proposal: Pick<StoredLandingAiProposal, "tipo">) => LANDING_AI_AGENTS[proposal.tipo].label
const targetOf = (proposal: Pick<StoredLandingAiProposal, "tipo" | "itens">) => (proposal.tipo === "bloco" && proposal.itens[0] ? ` em ${proposal.itens[0].rotulo}` : "")

/** Pedido e desfecho no histórico do rascunho (diagnóstico); falha aqui nunca derruba o pedido. */
async function recordOutcome(deps: LandingEditorDeps, proposal: Pick<StoredLandingAiProposal, "por" | "pedido">, descricao: string): Promise<void> {
    await appendLandingHistory(deps, { por: proposal.por, acao: "ia", descricao: descricao.slice(0, 500), pedido: proposal.pedido }).catch((error: unknown) => log(deps).warn({ err: error }, "[landing] Falha ao registrar o desfecho da IA no histórico"))
}

/**
 * Desfecho com erro: a proposta fica em `erro` com a frase do motivo (o editor mostra e oferece tentar de novo), as
 * travas da IA saem e o histórico do rascunho registra o pedido e o motivo.
 */
async function failProposal(deps: LandingEditorDeps, proposal: StoredLandingAiProposal, message: string, verb: "falhou" | "interrompido"): Promise<void> {
    const itens = proposal.tipo === "bloco" ? proposal.itens.map((entry) => (entry.status === "gerando" || entry.status === "pendente" ? { ...entry, status: "erro" as const, erro: message } : entry)) : undefined
    await update(deps, proposal.id, { status: "erro", mensagem: message, ...(itens ? { itens } : {}) }).catch(() => undefined)
    await unlockAi(deps, proposal).catch(() => undefined)
    await recordOutcome(deps, proposal, `${agentLabel(proposal)}: ${verb === "falhou" ? "falhou" : "pedido interrompido"}${targetOf(proposal)}: ${message}`)
}

/** Espera de teste: resolve quando a proposta termina de gerar (só para testes). */
export async function waitLandingAiIdle(id: string): Promise<void> {
    for (let i = 0; i < 500 && running.has(id); i++) await new Promise((resolve) => setTimeout(resolve, 5))
}

async function newProposal(deps: LandingEditorDeps, input: { tipo: LandingAiAgentKind; pedido: string; anexos: string[]; clientId: string }, actor: IntegrationsActor, itens: LandingAiProposalItem[], status: LandingAiProposalStatus): Promise<StoredLandingAiProposal> {
    const now = new Date()
    const proposal: StoredLandingAiProposal = { id: randomUUID().replace(/-/g, ""), tipo: input.tipo, status, pedido: input.pedido, por: actor.id, clientId: input.clientId, mensagem: null, aguardando: [], itens, avisos: [], anexos: input.anexos, aplicado: [], criadoEm: now, atualizadoEm: now }
    await ai(deps).store.create(proposal)
    return proposal
}

const item = (blocoId: string, rotulo: string, acao: LandingAiProposalItem["acao"], instrucao: string, extra: Partial<LandingAiProposalItem> = {}): LandingAiProposalItem => ({
    blocoId,
    rotulo,
    acao,
    status: "pendente",
    depois: null,
    destino: null,
    instrucao,
    recusa: null,
    alternativa: null,
    erro: null,
    exigeAceite: false,
    ...extra,
})

/** "Pedir para a IA alterar este elemento": valida, confere a disponibilidade e as travas e começa a gerar. */
export async function requestBlockDesign(deps: LandingEditorDeps, input: { blocoId: string; pedido: string; anexos: string[]; clientId: string }, actor: IntegrationsActor, options: LandingAiRequestOptions = {}): Promise<LandingAiProposalDto> {
    const availability = await landingAiAvailability(deps, "bloco")
    if (!availability.disponivel) throw new DomainError(409, availability.motivo!, "AI_UNAVAILABLE")
    const draft = await getLandingDraft(deps, actor.id)
    const found = findBlock(draft.documento, input.blocoId)
    if (!found) throw new DomainError(404, "O elemento não existe mais.", "NOT_FOUND")
    if (deps.editor.model.blocos[found.block.tipo]?.somenteLeitura) throw new DomainError(400, "Este elemento não tem conteúdo editável.", "AI_READONLY")
    const busy = await busyBlocks(deps, draft.documento, [input.blocoId], input.clientId)
    if (busy.length) throw new DomainError(409, lockedMessage(busy[0].nome), "LOCKED")
    const files = await loadFiles(deps, input.anexos)
    await assertModelReadsFiles(availability.settings, files.binary, new AbortController().signal)
    const proposal = await newProposal(deps, { ...input, tipo: "bloco" }, actor, [item(input.blocoId, blockLabel(deps.editor.model, draft.documento, input.blocoId), "alterar", input.pedido, { status: "gerando", exigeAceite: false })], "gerando")
    if (!(await lockForAi(deps, [input.blocoId], proposal))) {
        // Alguém pegou o elemento entre a conferência e a trava: nada é gerado.
        const holder = (await busyBlocks(deps, draft.documento, [input.blocoId], input.clientId))[0]
        await update(deps, proposal.id, { status: "cancelada", mensagem: lockedMessage(holder?.nome ?? null) })
        throw new DomainError(409, lockedMessage(holder?.nome ?? null), "LOCKED")
    }
    if (options.keepAliveMs) startKeepAlive(deps, proposal.id, options.keepAliveMs)
    start(deps, proposal, async (signal) => {
        const result = await designBlock(deps, { doc: draft.documento, block: found.block, pedido: input.pedido, files, signal, subject: input.blocoId })
        const done: LandingAiProposalItem = "block" in result ? { ...proposal.itens[0], status: "pronto", depois: result.block } : { ...proposal.itens[0], status: "recusado", recusa: result.recusa, alternativa: result.alternativa }
        await update(deps, proposal.id, { status: "block" in result ? "pronta" : "erro", itens: [done], mensagem: "block" in result ? null : result.recusa })
        if (!("block" in result)) await unlockAi(deps, proposal)
        await recordOutcome(deps, proposal, "block" in result ? `Designer de bloco: proposta pronta para ${done.rotulo}` : `Designer de bloco: ${done.rotulo} recusado: ${result.recusa}`)
    })
    return toProposalDto(deps, proposal)
}

/** Designer da página: planeja, espera os elementos livres, trava e delega (no máximo 3 ao mesmo tempo). */
export async function requestPageDesign(deps: LandingEditorDeps, input: { pedido: string; anexos: string[]; clientId: string }, actor: IntegrationsActor, requestOptions: LandingAiRequestOptions = {}): Promise<LandingAiProposalDto> {
    const options = ai(deps)
    const page = await landingAiAvailability(deps, "pagina")
    if (!page.disponivel) throw new DomainError(409, page.motivo!, "AI_UNAVAILABLE")
    const block = await landingAiAvailability(deps, "bloco")
    if (!block.disponivel) throw new DomainError(409, block.motivo!, "AI_UNAVAILABLE")
    const files = await loadFiles(deps, input.anexos)
    await assertModelReadsFiles(page.settings, files.binary, new AbortController().signal)
    const proposal = await newProposal(deps, { ...input, tipo: "pagina" }, actor, [], "planejando")
    await options.store.appendConversation(actor.id, [{ papel: "pessoa", texto: input.pedido, em: new Date().toISOString(), propostaId: proposal.id }])
    if (requestOptions.keepAliveMs) startKeepAlive(deps, proposal.id, requestOptions.keepAliveMs)
    start(deps, proposal, async (signal) => {
        const model = deps.editor.model
        const draft = await getLandingDraft(deps, actor.id)
        const current = await deps.current()
        const conversa = await options.store.getConversation(actor.id)
        const text = await (options.generate ?? defaultLandingAiGenerate)({
            agentKey: LANDING_AI_AGENTS.pagina.key,
            settings: page.settings,
            instructions: pageDesignerInstructions(page.settings.instrucoes, options.contexto ?? null),
            prompt: pageDesignerPrompt({ model, doc: draft.documento, current: current.documento, pedido: input.pedido, conversa, textFiles: files.text }),
            files: files.binary,
            signal,
            subject: "pagina",
        })
        const plan = pageAnswerSchema.safeParse(parseJsonAnswer(text))
        if (!plan.success) throw new DomainError(502, "A IA não devolveu um plano no formato esperado. Tente de novo.", "AI_INVALID_ANSWER")
        await options.store.appendConversation(actor.id, [{ papel: "ia", texto: plan.data.resposta, em: new Date().toISOString(), propostaId: proposal.id }])
        const doc = draft.documento
        const cites = (blocoId: string) => input.pedido.includes(blocoId) || input.pedido.toLowerCase().includes(blockLabel(model, doc, blocoId).split(" · ")[0].toLowerCase())
        const itens: LandingAiProposalItem[] = []
        for (const entry of plan.data.alterar) {
            const found = findBlock(doc, entry.blocoId)
            if (!found || model.blocos[found.block.tipo]?.somenteLeitura) continue
            if (found.block.origem === "ia" && !cites(entry.blocoId)) continue
            itens.push(item(entry.blocoId, blockLabel(model, doc, entry.blocoId), "alterar", entry.instrucao, { exigeAceite: found.block.origem === "ia" }))
        }
        for (const entry of plan.data.criar) {
            const section = findSection(doc, entry.secaoId)
            if (!section || !model.blocos[entry.tipo]?.novo || !blockAllowedIn(model, section.section.tipo, entry.tipo)) continue
            const created = createLandingBlock(model, entry.tipo, { origem: "ia" })
            itens.push(item(created.id, `${model.blocos[entry.tipo]!.label} novo · ${section.section.rotuloMenu ?? model.secoes[section.section.tipo]?.label ?? "Seção"}`, "criar", entry.instrucao, { depois: created, destino: { secaoId: entry.secaoId, indice: entry.indice } }))
        }
        for (const blocoId of plan.data.remover) {
            const found = findBlock(doc, blocoId)
            if (!found || (found.block.origem === "ia" && !cites(blocoId))) continue
            itens.push(item(blocoId, blockLabel(model, doc, blocoId), "remover", "Remover", { status: "pronto", exigeAceite: found.block.origem === "ia" }))
        }
        const motion = planMotion(deps, doc, plan.data.movimento)
        await update(deps, proposal.id, { mensagem: plan.data.resposta, itens, status: itens.length ? "aguardando" : "pronta", movimento: motion.movimento, avisos: motion.aviso ? [motion.aviso] : [] })
        if (!itens.length) {
            await recordOutcome(deps, proposal, motion.movimento ? "Designer da página: proposta pronta (movimento)" : "Designer da página: nada a mudar")
            return
        }

        // Espera os elementos existentes ficarem livres (outras pessoas editando).
        const targets = itens.filter((entry) => entry.acao !== "criar").map((entry) => entry.blocoId)
        // Só gera com TODOS travados: se alguém pegou um elemento entre a conferência e a trava, volta a esperar.
        for (;;) {
            if (signal.aborted) return
            const busy = await busyBlocks(deps, doc, targets, input.clientId)
            const changed = JSON.stringify(busy) !== JSON.stringify((await options.store.get(proposal.id))?.aguardando ?? [])
            if (!busy.length && (await lockForAi(deps, targets, proposal))) break
            if (busy.length && changed) await update(deps, proposal.id, { aguardando: busy, status: "aguardando" })
            await new Promise((resolve) => setTimeout(resolve, options.waitMs ?? 2000))
        }
        if (signal.aborted) {
            await unlockAi(deps, proposal)
            return
        }
        await update(deps, proposal.id, { aguardando: [], status: "gerando", itens: itens.map((entry) => (entry.acao === "remover" ? entry : { ...entry, status: "gerando" })) })

        // Delegação ao Designer de bloco (no máximo 3 ao mesmo tempo), com andamento por elemento.
        const latest = await getLandingDraft(deps, actor.id)
        const queue = itens.filter((entry) => entry.acao !== "remover")
        const results = new Map<string, LandingAiProposalItem>()
        const worker = async () => {
            for (let next = queue.shift(); next; next = queue.shift()) {
                if (signal.aborted) return
                const source = next.acao === "criar" ? next.depois! : findBlock(latest.documento, next.blocoId)?.block
                let done: LandingAiProposalItem
                try {
                    if (!source) throw new DomainError(409, "O elemento não existe mais.", "NOT_FOUND")
                    const result = await designBlock(deps, { doc: latest.documento, block: source, pedido: `${next.instrucao}\n\n(Pedido original: ${input.pedido})`, files, signal, subject: next.blocoId })
                    done = "block" in result ? { ...next, status: "pronto", depois: result.block } : { ...next, status: "recusado", recusa: result.recusa, alternativa: result.alternativa }
                } catch (error) {
                    if (signal.aborted) return
                    done = { ...next, status: "erro", erro: error instanceof DomainError ? error.message : "Falha ao gerar este elemento." }
                }
                results.set(done.blocoId, done)
                const stored = await options.store.get(proposal.id)
                await update(deps, proposal.id, { itens: (stored?.itens ?? itens).map((entry) => results.get(entry.blocoId) ?? entry) })
            }
        }
        await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker))
        if (signal.aborted) return
        await update(deps, proposal.id, { status: "pronta" })
        const ready = [...results.values()].filter((entry) => entry.status === "pronto").length
        const failed = [...results.values()].filter((entry) => entry.status === "erro" || entry.status === "recusado").length
        await recordOutcome(deps, proposal, `Designer da página: proposta pronta (${ready} elemento(s) pronto(s)${failed ? `, ${failed} com erro ou recusa` : ""})`)
    })
    return toProposalDto(deps, proposal)
}

async function requireOpen(deps: LandingEditorDeps, id: string, actor: IntegrationsActor): Promise<StoredLandingAiProposal> {
    const proposal = await ai(deps).store.get(id)
    if (!proposal) throw new DomainError(404, "Proposta não encontrada.", "NOT_FOUND")
    if (proposal.por !== actor.id) throw new DomainError(403, "Só quem pediu pode aplicar, descartar ou cancelar esta proposta.", "FORBIDDEN")
    return proposal
}

/**
 * Aplica a proposta (inteira ou os itens escolhidos) sobre o rascunho ATUAL: cada bloco alterado substitui o atual,
 * os novos entram no lugar indicado e os removidos saem — tudo numa gravação do editor (regras, schema, slots e travas
 * dos outros). Blocos que exigem aceite individual só entram quando escolhidos.
 */
export async function applyLandingProposal(deps: LandingEditorDeps, id: string, input: { itens: string[] | null; clientId: string }, actor: IntegrationsActor): Promise<LandingAiProposalDto> {
    const proposal = await requireOpen(deps, id, actor)
    if (proposal.status !== "pronta") throw new DomainError(409, "A proposta ainda não está pronta (ou já foi aplicada ou descartada).", "AI_NOT_READY")
    const chosen = proposal.itens.filter((entry) => (entry.status === "pronto" && (input.itens ? input.itens.includes(entry.blocoId) : !entry.exigeAceite)))
    const motion = motionOps(proposal.movimento)
    if (!chosen.length && !motion.length) throw new DomainError(400, "Escolha ao menos um elemento para aplicar.", "AI_NOTHING_CHOSEN")
    const draft = await getLandingDraft(deps, actor.id)
    const doc = draft.documento
    const ops: LandingOp[] = []
    const snapshots: StoredLandingAiProposal["aplicado"] = []
    for (const entry of chosen) {
        const found = findBlock(doc, entry.blocoId)
        if (entry.acao === "alterar" && found && entry.depois) {
            ops.push({ op: "replace-block", bloco: { ...entry.depois, id: entry.blocoId, origem: "ia" } as unknown as Record<string, unknown> })
            snapshots.push({ blocoId: entry.blocoId, antes: found.block, depois: { ...entry.depois, origem: "ia" }, posicao: null })
        } else if (entry.acao === "criar" && entry.depois && entry.destino && findSection(doc, entry.destino.secaoId)) {
            ops.push({ op: "insert-block", secao: entry.destino.secaoId, indice: entry.destino.indice, bloco: { ...entry.depois, origem: "ia" } as unknown as Record<string, unknown> })
            snapshots.push({ blocoId: entry.blocoId, antes: null, depois: { ...entry.depois, origem: "ia" }, posicao: entry.destino })
        } else if (entry.acao === "remover" && found) {
            ops.push({ op: "remove-block", bloco: entry.blocoId })
            snapshots.push({ blocoId: entry.blocoId, antes: found.block, depois: null, posicao: { secaoId: found.section.id, indice: found.blockIndex } })
        }
    }
    const motionApplied: NonNullable<StoredLandingAiProposal["movimentoAplicado"]> = []
    for (const op of motion) {
        if (op.op === "set-motion" && op.alvo === "secao" && !findSection(doc, op.id ?? "")) continue
        motionApplied.push({ desfazer: invertLandingOp(doc, op), depois: op.op === "set-motion" ? op.valor : null })
        ops.push(op)
    }
    if (!ops.length) throw new DomainError(409, "Os elementos da proposta não existem mais no rascunho.", "AI_STALE")
    await patchLandingDraft(deps, { revisao: draft.revisao, clientId: input.clientId, ops, confirmar: true }, actor, {
        historyAction: "ia",
        pedido: proposal.pedido,
        auditAction: "APLICAR_IA",
        guard: async (current, changes) => {
            const { assertUnlocked } = await import("./locks")
            await assertUnlocked(deps, current, changes, input.clientId)
        },
    })
    const applied = new Set(snapshots.map((snapshot) => snapshot.blocoId))
    await update(deps, id, { status: "aplicada", aplicado: snapshots, movimentoAplicado: motionApplied, itens: proposal.itens.map((entry) => (applied.has(entry.blocoId) ? { ...entry, status: "aplicado" } : entry)) })
    stopKeepAlive(id)
    await unlockAi(deps, proposal)
    return toProposalDto(deps, (await ai(deps).store.get(id))!)
}

/** Descarta (ou cancela a geração/espera): para o trabalho, solta as travas da IA. */
export async function discardLandingProposal(deps: LandingEditorDeps, id: string, actor: IntegrationsActor | null, motivo: "descartada" | "cancelada" = "descartada"): Promise<void> {
    const proposal = actor ? await requireOpen(deps, id, actor) : await ai(deps).store.get(id)
    if (!proposal || FINAL.includes(proposal.status) && proposal.status !== "erro") return
    running.get(id)?.abort()
    stopKeepAlive(id)
    await update(deps, id, { status: motivo })
    await unlockAi(deps, proposal)
    if (WORKING.includes(proposal.status)) await recordOutcome(deps, proposal, `${agentLabel(proposal)}: pedido cancelado${targetOf(proposal)}`)
}

/**
 * "Desfazer proposta": volta cada bloco ao retrato de antes. Bloco que alguém mudou depois da aplicação é pulado, com
 * aviso (não desfaz por cima do trabalho de outra pessoa).
 */
export async function undoLandingProposal(deps: LandingEditorDeps, id: string, clientId: string, actor: IntegrationsActor): Promise<LandingAiProposalDto> {
    const proposal = await requireOpen(deps, id, actor)
    if (proposal.status !== "aplicada") throw new DomainError(409, "Só dá para desfazer uma proposta aplicada.", "AI_NOT_APPLIED")
    const draft = await getLandingDraft(deps, actor.id)
    const ops: LandingOp[] = []
    const avisos: string[] = []
    for (const snapshot of proposal.aplicado) {
        const now = findBlock(draft.documento, snapshot.blocoId)?.block ?? null
        if (hashBlock(now) !== hashBlock(snapshot.depois)) {
            avisos.push(`Não foi possível desfazer "${blockLabel(deps.editor.model, draft.documento, snapshot.blocoId)}": o elemento foi alterado depois.`)
            continue
        }
        if (snapshot.antes && snapshot.depois) ops.push({ op: "replace-block", bloco: snapshot.antes as unknown as Record<string, unknown> })
        else if (!snapshot.antes && snapshot.depois) ops.push({ op: "remove-block", bloco: snapshot.blocoId })
        else if (snapshot.antes && !snapshot.depois && snapshot.posicao && findSection(draft.documento, snapshot.posicao.secaoId)) ops.push({ op: "insert-block", secao: snapshot.posicao.secaoId, indice: snapshot.posicao.indice, bloco: snapshot.antes as unknown as Record<string, unknown> })
    }
    const motionUndo: LandingOp[] = []
    for (const entry of proposal.movimentoAplicado ?? []) {
        if (JSON.stringify(motionValue(draft.documento, entry.desfazer)) !== JSON.stringify(entry.depois ?? null)) {
            avisos.push("Não foi possível desfazer parte do movimento: ele foi alterado depois.")
            continue
        }
        motionUndo.push(entry.desfazer)
    }
    ops.reverse()
    ops.push(...motionUndo.reverse())
    if (ops.length) await patchLandingDraft(deps, { revisao: draft.revisao, clientId, ops, confirmar: true }, actor, { historyAction: "ia", pedido: `Desfazer: ${proposal.pedido}`, auditAction: "APLICAR_IA" })
    stopKeepAlive(id)
    await update(deps, id, { status: "desfeita", avisos })
    await recordAudit({ userId: actor.id, entidade: deps.editor.draftAuditEntity ?? "LandingRascunho", entidadeId: id, acao: "DESFAZER_IA", depois: { desfeitos: ops.length, pulados: avisos.length } }).catch(() => undefined)
    return toProposalDto(deps, (await ai(deps).store.get(id))!)
}

/** Travas da IA vencidas (quem pediu perdeu a conexão): as propostas delas são descartadas. */
export async function discardProposalsOf(deps: LandingEditorDeps, proposalIds: string[]): Promise<void> {
    if (!deps.editor.ai) return
    for (const id of new Set(proposalIds)) {
        try {
            const proposal = await deps.editor.ai.store.get(id)
            // Ainda trabalhando sem o sinal do servidor: o processo caiu ou reiniciou no meio. Vira erro visível, não some.
            if (proposal && WORKING.includes(proposal.status)) {
                running.get(id)?.abort()
                stopKeepAlive(id)
                await failProposal(deps, proposal, LANDING_AI_INTERRUPTED_MESSAGE, "interrompido")
            } else await discardLandingProposal(deps, id, null)
        } catch (error) {
            log(deps).warn({ err: error, proposta: id }, "[landing] Falha ao encerrar a proposta de trava vencida")
        }
    }
}

/** Propostas abertas de QUEM PEDIU (pedido e conteúdo proposto não aparecem para as outras pessoas). */
export async function listOpenProposals(deps: LandingEditorDeps, actorId: string): Promise<LandingAiProposalDto[]> {
    if (!deps.editor.ai) return []
    const mine = (await deps.editor.ai.store.listOpen()).filter((proposal) => proposal.por === actorId)
    return Promise.all(mine.map((proposal) => toProposalDto(deps, proposal)))
}

/** Uma proposta, só para quem pediu (para as outras pessoas, 404: nem a existência vaza). */
export async function getProposal(deps: LandingEditorDeps, id: string, actorId: string): Promise<LandingAiProposalDto> {
    const proposal = await ai(deps).store.get(id)
    if (!proposal || proposal.por !== actorId) throw new DomainError(404, "Proposta não encontrada.", "NOT_FOUND")
    return toProposalDto(deps, proposal)
}

export async function landingConversation(deps: LandingEditorDeps, actorId: string): Promise<LandingAiConversationMessage[]> {
    return deps.editor.ai ? deps.editor.ai.store.getConversation(actorId) : []
}
