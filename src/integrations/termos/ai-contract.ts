import { z } from "zod"
import { LEGAL_NOTES_MAX, LEGAL_TEXT_MAX } from "./constants"

/**
 * Contrato do Redator de termos (módulo PURO, MON-13): a pergunta estruturada que o agente devolve, a resposta da tela,
 * a ação de cada turno, a proposta e as pendências. "Não sei" existe em toda pergunta (o servidor acrescenta) e vira
 * pendência; pendência bloqueia a publicação (decisão do dono, 01/12/2026).
 */

/** Chave da configuração do agente (`ai_feature_settings`) e origem do consumo. */
export const LEGAL_AI_AGENT = {
    key: "legal-terms-interviewer",
    label: "Redator de termos",
    role: "Entrevista a pessoa sobre o site e propõe os termos de uso e a política de privacidade, sem inventar dados",
} as const

/** Temas da entrevista (checklist do agente e do guia do MCP). */
export const LEGAL_AI_TOPICS = [
    "site",
    "controlador",
    "contas",
    "dados",
    "finalidades",
    "base-legal",
    "cookies",
    "cookies-terceiros",
    "compartilhamento",
    "transferencia-internacional",
    "retencao",
    "direitos",
    "encarregado",
    "contato",
    "seguranca",
    "menores",
    "alteracoes",
    "foro",
    "outros",
] as const
export type LegalAiTopic = (typeof LEGAL_AI_TOPICS)[number]

export const LEGAL_AI_TOPIC_LABELS: Record<LegalAiTopic, string> = {
    site: "O site e o serviço",
    controlador: "Quem é o responsável (controlador)",
    contas: "Contas e cadastro",
    dados: "Dados coletados",
    finalidades: "Finalidades do uso dos dados",
    "base-legal": "Base legal (LGPD)",
    cookies: "Cookies próprios",
    "cookies-terceiros": "Cookies e ferramentas de terceiros",
    compartilhamento: "Compartilhamento com terceiros",
    "transferencia-internacional": "Transferência internacional",
    retencao: "Retenção e exclusão",
    direitos: "Direitos do titular",
    encarregado: "Encarregado (DPO)",
    contato: "Contato",
    seguranca: "Segurança",
    menores: "Crianças e adolescentes",
    alteracoes: "Alterações dos termos",
    foro: "Lei aplicável e foro",
    outros: "Outros",
}

/** Opção "Não sei": sempre a última de toda pergunta, exclusiva, e vira pendência. */
export const LEGAL_AI_DONT_KNOW_ID = "nao-sei"
export const LEGAL_AI_DONT_KNOW = { id: LEGAL_AI_DONT_KNOW_ID, rotulo: "Não sei", descricao: "Fica como pendência no resumo" } as const

/** Teto de perguntas por sessão: a partir dele, o agente precisa propor. */
export const LEGAL_AI_MAX_QUESTIONS = 40
export const LEGAL_AI_REQUEST_MAX = 2000
export const LEGAL_AI_ANSWER_TEXT_MAX = 2000
export const LEGAL_AI_SUMMARY_MAX_ITEMS = 20
export const LEGAL_AI_PENDING_MAX = 30
/** Evento no canal `private-integration-termos` quando uma sessão muda. Payload mínimo: `{ sessaoId }`. */
export const LEGAL_AI_CHANGED_EVENT = "legal-ai-changed"

export const LEGAL_AI_SESSION_ID_PATTERN = /^[a-f0-9]{32}$/
export const LEGAL_AI_QUESTION_ID_PATTERN = /^[a-f0-9]{16}$/

export const LEGAL_AI_INTERRUPTED_MESSAGE = "A geração foi interrompida (o servidor reiniciou ou a conexão caiu). Tente de novo."
export const LEGAL_AI_CANCELLED_MESSAGE = "Pedido cancelado. Use \"Tentar de novo\" para continuar a entrevista."
export const LEGAL_AI_BASE_CHANGED_MESSAGE = "Outra versão foi publicada depois desta proposta. Revise e gere de novo."
export const LEGAL_AI_REVISION_MESSAGE = "A proposta mudou enquanto você revisava. Confira a versão atual e publique de novo."
export const LEGAL_AI_UNCHANGED_MESSAGE = "Os textos são iguais aos da versão vigente."
export const legalAiPendingMessage = (count: number) => `Resolva ${count === 1 ? "a pendência" : `as ${count} pendências`} antes de publicar.`

// ── O que o agente devolve ────────────────────────────────────────────────────

const topic = z.enum(LEGAL_AI_TOPICS, { error: "Tema inválido" })

export const legalAiOptionSchema = z.strictObject({
    id: z.string({ error: "Opção sem id" }).regex(/^[a-z0-9-]{1,40}$/, "Id da opção inválido (use letras minúsculas, números e hífen)"),
    rotulo: z.string({ error: "Opção sem rótulo" }).trim().min(1, "Opção sem rótulo").max(120, "Rótulo da opção com mais de 120 caracteres"),
    descricao: z.string().trim().max(240, "Descrição da opção com mais de 240 caracteres").optional(),
})
export type LegalAiOption = z.infer<typeof legalAiOptionSchema>

/** Pergunta estruturada como o agente devolve (sem id e sem o "Não sei", que o servidor acrescenta). */
export const legalAiQuestionSchema = z.strictObject({
    tema: topic,
    pergunta: z.string({ error: "Escreva a pergunta" }).trim().min(3, "Escreva a pergunta").max(300, "Pergunta com mais de 300 caracteres"),
    contexto: z.string().trim().max(600, "Contexto com mais de 600 caracteres").default(""),
    tipo: z.enum(["unica", "multipla", "texto"], { error: "Tipo da pergunta inválido (unica, multipla ou texto)" }),
    opcoes: z.array(legalAiOptionSchema).max(9, "Use no máximo 8 opções").default([]),
    textoLivre: z.strictObject({ permitido: z.boolean(), rotulo: z.string().trim().max(80).optional() }).default({ permitido: false }),
    retomaPerguntaId: z.string().regex(LEGAL_AI_QUESTION_ID_PATTERN).nullable().optional(),
})
export type LegalAiQuestionInput = z.input<typeof legalAiQuestionSchema>

export const legalAiPendingInputSchema = z.strictObject({
    tema: topic,
    descricao: z.string({ error: "Descreva a pendência" }).trim().min(3, "Descreva a pendência").max(300, "Pendência com mais de 300 caracteres"),
})

const legalText = (label: string) =>
    z
        .string({ error: `Informe ${label}` })
        .trim()
        .min(1, `Informe ${label}`)
        .max(LEGAL_TEXT_MAX, `O texto excede ${LEGAL_TEXT_MAX.toLocaleString("pt-BR")} caracteres`)

/** Proposta: os dois textos completos, o resumo das mudanças e o que ficou pendente. */
export const legalAiProposalInputSchema = z.strictObject({
    termosDeUso: legalText("os termos de uso"),
    politicaPrivacidade: legalText("a política de privacidade"),
    resumo: z.array(z.string().trim().min(1).max(300, "Item do resumo com mais de 300 caracteres")).min(1, "Resuma as mudanças em pelo menos um item").max(LEGAL_AI_SUMMARY_MAX_ITEMS, `Resuma em no máximo ${LEGAL_AI_SUMMARY_MAX_ITEMS} itens`),
    pendencias: z.array(legalAiPendingInputSchema).max(LEGAL_AI_PENDING_MAX, `No máximo ${LEGAL_AI_PENDING_MAX} pendências`).default([]),
})
export type LegalAiProposalInput = z.input<typeof legalAiProposalInputSchema>

/** Ação de um turno do agente: UMA pergunta (R2) ou a proposta. */
export const legalAiActionSchema = z.discriminatedUnion("acao", [
    z.strictObject({ acao: z.literal("perguntar"), comentario: z.string().trim().max(400).optional(), pergunta: legalAiQuestionSchema }),
    z.strictObject({ acao: z.literal("propor"), ...legalAiProposalInputSchema.shape }),
])
export type LegalAiAction = z.output<typeof legalAiActionSchema>

// ── O que a tela envia ────────────────────────────────────────────────────────

const questionId = z.string({ error: "Pergunta inválida" }).regex(LEGAL_AI_QUESTION_ID_PATTERN, "Pergunta inválida")
const answerOptions = z.array(z.string().regex(/^[a-z0-9-]{1,40}$/, "Opção inválida")).max(9, "Opções demais")
const answerText = z.string().trim().max(LEGAL_AI_ANSWER_TEXT_MAX, `Use no máximo ${LEGAL_AI_ANSWER_TEXT_MAX} caracteres`)

export const legalAiAnswerSchema = z.strictObject({ perguntaId: questionId, opcoes: answerOptions, texto: answerText })
export type LegalAiAnswerInput = z.input<typeof legalAiAnswerSchema>

/** Respostas às pendências: as de "Não sei" pela pergunta de origem; as do agente, por texto. */
export const legalAiPendingAnswersSchema = z.strictObject({
    respostas: z
        .array(z.strictObject({ pendenciaId: z.string().regex(/^[a-f0-9]{16}$/, "Pendência inválida"), opcoes: answerOptions, texto: answerText }))
        .min(1, "Responda pelo menos uma pendência")
        .max(LEGAL_AI_PENDING_MAX),
})

export const legalAiStartSchema = z.strictObject({ recomecar: z.boolean().optional() })
export const legalAiAdjustSchema = z.strictObject({ pedido: z.string({ error: "Descreva o ajuste" }).trim().min(3, "Descreva o ajuste").max(LEGAL_AI_REQUEST_MAX, `Use no máximo ${LEGAL_AI_REQUEST_MAX} caracteres`) })
export const legalAiPublishSchema = z.strictObject({
    revisao: z.number({ error: "Revisão inválida" }).int("Revisão inválida").min(1, "Revisão inválida"),
    notas: z.string().trim().max(LEGAL_NOTES_MAX, `Use no máximo ${LEGAL_NOTES_MAX} caracteres`).default(""),
})

// ── DTOs ─────────────────────────────────────────────────────────────────────

export type LegalAiChannel = "tela" | "mcp"
export type LegalAiStatus = "pensando" | "aguardando" | "proposta" | "erro" | "publicada" | "descartada"
export const LEGAL_AI_OPEN_STATUSES: readonly LegalAiStatus[] = ["pensando", "aguardando", "proposta", "erro"]

export interface LegalAiQuestionDto {
    id: string
    tema: LegalAiTopic
    pergunta: string
    contexto: string
    tipo: "unica" | "multipla" | "texto"
    /** Opções na ordem, com "Não sei" sempre por último. */
    opcoes: { id: string; rotulo: string; descricao: string | null }[]
    textoLivre: { permitido: boolean; rotulo: string | null }
    /** Re-pergunta de uma pendência (a pergunta de origem). */
    retomaPerguntaId: string | null
}

export interface LegalAiAnswerDto {
    perguntaId: string
    opcoes: string[]
    rotulos: string[]
    texto: string
    naoSei: boolean
}

export interface LegalAiMessageDto {
    id: string
    papel: "agente" | "usuario" | "sistema"
    tipo: "pergunta" | "resposta" | "comentario" | "ajuste" | "proposta" | "erro"
    em: string
    texto: string | null
    pergunta: LegalAiQuestionDto | null
    resposta: LegalAiAnswerDto | null
}

export interface LegalAiPendingDto {
    id: string
    tema: LegalAiTopic
    descricao: string
    /** `nao-sei`: a pessoa respondeu "Não sei" (responde de novo pela mesma pergunta); `agente`: o agente declarou. */
    origem: "nao-sei" | "agente"
    perguntaId: string | null
}

export interface LegalAiProposalDto {
    termosDeUso: string
    politicaPrivacidade: string
    resumo: string[]
    pendencias: LegalAiPendingDto[]
    igualVigente: boolean
    publicavel: boolean
    /** Por que não pode publicar (pendências, igual à vigente, fora de "proposta"). */
    motivo: string | null
}

export interface LegalAiSessionDto {
    id: string
    canal: LegalAiChannel
    status: LegalAiStatus
    versaoBase: number
    revisao: number
    mensagens: LegalAiMessageDto[]
    perguntaPendente: LegalAiQuestionDto | null
    proposta: LegalAiProposalDto | null
    erro: string | null
    perguntasFeitas: number
    versaoPublicada: number | null
    criadoEm: string
    atualizadoEm: string
}

export interface LegalAiStateDto {
    disponivel: boolean
    motivo: string | null
    sessao: LegalAiSessionDto | null
}

/** Pode publicar? (status, pendências e texto igual à vigente; a versão base e a revisão o servidor confere). */
export function legalAiPublishBlock(input: { status: LegalAiStatus; pendencias: readonly unknown[]; igualVigente: boolean }): string | null {
    if (input.status !== "proposta") return "Não há proposta pronta para publicar."
    if (input.pendencias.length > 0) return legalAiPendingMessage(input.pendencias.length)
    if (input.igualVigente) return LEGAL_AI_UNCHANGED_MESSAGE
    return null
}
