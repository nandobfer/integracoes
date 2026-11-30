import { z } from "zod"
import type { LandingDiff } from "./document/diff"
import type { LandingDocument } from "./document/model"
import { landingOpsSchema } from "./document/ops"

/**
 * Contrato do editor da Landing Page (módulo PURO): capacidades, rascunho no servidor, eventos de tempo real e os
 * corpos das rotas. Os schemas de escrita são estritos e sem `.default()`.
 */

/** Canal de presença do editor: só quem edita o rascunho. Eventos do servidor e client events (cursor e seleção). */
export const LANDING_EDITOR_CHANNEL = "presence-integration-landing-editor"

export const LANDING_EDITOR_EVENTS = {
    /** Rascunho alterado: `{ revisao, clientId, por, porNome, blocos, secoes }`. */
    patched: "landing-draft-patched",
    /** Rascunho trocado inteiro (descartado ou restaurado): `{ revisao, motivo, por, porNome }`. */
    reset: "landing-draft-reset",
    /** Versão publicada a partir do rascunho: `{ versao, por, porNome }`. */
    published: "landing-draft-published",
    /** Travas mudaram: `{ blocos }`. */
    locks: "landing-locks-changed",
    /** Proposta ou conversa de IA mudou: `{ id, tipo, status }`. */
    ai: "landing-ai-changed",
} as const

/** Client events (sem gravação; o formato é conferido ao receber). */
export const LANDING_CLIENT_EVENTS = { cursor: "client-cursor", selection: "client-selection" } as const

/** O que a pessoa pode fazer no editor (UI e API). */
export interface LandingAbilities {
    ver: boolean
    editar: boolean
    ia: boolean
    publicar: boolean
}

export const LANDING_NO_ABILITIES: LandingAbilities = { ver: false, editar: false, ia: false, publicar: false }

export const LANDING_ABILITY_MESSAGES = {
    ver: "Você não tem permissão para ver a página de apresentação.",
    editar: "Você não tem permissão para editar o rascunho da página de apresentação.",
    ia: "Você não tem permissão para usar os agentes de IA da página de apresentação.",
    publicar: "Você não tem permissão para publicar nem descartar o rascunho.",
} as const

export const LANDING_HISTORY_ACTIONS = ["editar", "estrutura", "restaurar", "descartar", "ia", "publicar"] as const
export type LandingHistoryAction = (typeof LANDING_HISTORY_ACTIONS)[number]

export interface LandingDraftHistoryEntry {
    em: string
    por: string
    porNome: string | null
    acao: LandingHistoryAction
    descricao: string
    /** Pedido feito à IA que originou a alteração. */
    pedido: string | null
}

export interface LandingDraftDto {
    documento: LandingDocument
    revisao: number
    /** Versão vigente quando o rascunho foi criado ou atualizado pela última publicação (0 = conteúdo de fábrica). */
    baseVersao: number
    atualizadoEm: string
    historico: LandingDraftHistoryEntry[]
}

export interface LandingEditorVersion {
    versao: number
    publicadoEm: string
    publicadoPor: string
    publicadoPorNome: string | null
    notas: string
}

export interface LandingEditorStateDto {
    capacidades: LandingAbilities
    /** Vigente (`null` = conteúdo de fábrica) e histórico das versões publicadas. */
    vigente: LandingEditorVersion | null
    historico: LandingEditorVersion[]
    /** Documento vigente (ou o de fábrica): base do resumo e da prévia de quem só vê. */
    documentoVigente: LandingDocument
    /** Rascunho no servidor (`null` para quem só vê). */
    rascunho: LandingDraftDto | null
}

export interface LandingDraftSummaryDto {
    diff: LandingDiff
    texto: string
    avisos: string[]
    proximaVersao: number
}

export const LANDING_CLIENT_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/

export const landingDraftPatchSchema = z.strictObject({
    revisao: z.number({ error: "Revisão inválida" }).int().min(0),
    clientId: z.string({ error: "Sessão do editor inválida" }).regex(LANDING_CLIENT_ID_PATTERN, "Sessão do editor inválida"),
    ops: landingOpsSchema,
    /** Fim de uma edição (Enter, saída do campo, ação de estrutura): entra no histórico e na auditoria. */
    confirmar: z.boolean({ error: "Informe se a edição terminou" }),
})
export type LandingDraftPatchInput = z.infer<typeof landingDraftPatchSchema>

export interface LandingDraftPatchResult {
    revisao: number
    documento: LandingDocument
}

export const landingDraftCssSchema = z.strictObject({ documento: z.unknown() })

export interface LandingCssDto {
    hash: string
    css: string
    /** Classes que não geraram estilo (escritas errado ou inexistentes). */
    classesInvalidas: string[]
}

export const landingRestoreSchema = z.strictObject({ versao: z.number({ error: "Versão inválida" }).int().min(1, "Versão inválida") })

export const LANDING_PUBLISH_NOTES_MAX = 500

export const landingEditorPublishSchema = z.strictObject({
    revisao: z.number({ error: "Revisão inválida" }).int().min(0),
    notas: z.string({ error: "Resumo inválido" }).trim().max(LANDING_PUBLISH_NOTES_MAX, `Use no máximo ${LANDING_PUBLISH_NOTES_MAX} caracteres`),
})

export const LANDING_DRAFT_CHANGED_MESSAGE = "O rascunho mudou enquanto você revisava. Confira a prévia e publique de novo."
export const LANDING_CSS_FAILED_MESSAGE = "Não foi possível gerar o estilo da página. Revise as classes dos slots e tente de novo."

// ── Travas ───────────────────────────────────────────────────────────────────

/** Trava vence com 30 s sem sinal (sinal a cada 10 s) ou 5 min sem interação. */
export const LANDING_LOCK_SIGNAL_MS = 30_000
export const LANDING_LOCK_HEARTBEAT_MS = 10_000
export const LANDING_LOCK_IDLE_MS = 5 * 60_000

export type LandingLockReason = "pessoa" | "ia"

export interface LandingLockDto {
    blocoId: string
    dono: string
    donoNome: string | null
    clientId: string
    motivo: LandingLockReason
    propostaId: string | null
}

const lockBlockId = z.string({ error: "Elemento inválido" }).regex(/^[A-Za-z0-9_-]{2,60}$/, "Elemento inválido")
const lockClientId = z.string({ error: "Sessão do editor inválida" }).regex(LANDING_CLIENT_ID_PATTERN, "Sessão do editor inválida")

export const landingLockSchema = z.strictObject({ blocoId: lockBlockId, clientId: lockClientId })
export const landingHeartbeatSchema = z.strictObject({ clientId: lockClientId, interacao: z.boolean({ error: "Informe se houve interação" }) })

/** Client event do cursor: posição na PÁGINA (px), no modo da prévia de quem envia. Validado ao receber. */
export const landingCursorEventSchema = z.strictObject({ x: z.number().finite().min(0).max(20000), y: z.number().finite().min(0).max(200000), modo: z.enum(["desktop", "celular"]) })
/** Client event da seleção: o elemento selecionado (ou nenhum). */
export const landingSelectionEventSchema = z.strictObject({ blocoId: lockBlockId.nullable(), secaoId: lockBlockId.nullable() })

/** No máximo 10 client events por segundo (cursor e seleção). */
export const LANDING_CLIENT_EVENT_INTERVAL_MS = 100
