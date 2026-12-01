import { z, type ZodType } from "zod"
import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Landing Page" (subpath `/landing`) — parte PURA: a definição, o schema da publicação (montado a partir do
 * schema de conteúdo do app, o mesmo na tela, na API e nas ferramentas), os DTOs e os textos de regra. Cada publicação
 * gera uma versão imutável com o conteúdo inteiro; a vigente é a maior publicada e, sem publicação, vale o conteúdo de
 * fábrica do app. O formato do conteúdo e o armazenamento são do app (`landingServer({ store, contentSchema, ... })`).
 */

export * from "./document"
export * from "./editor-contract"

export const LANDING_INTEGRATION_ID = "landing"
export const LANDING_NOTES_MAX = 500
export const LANDING_UNCHANGED_MESSAGE = "O conteúdo é igual ao da versão vigente."
export const LANDING_CONFLICT_MESSAGE = "Outra versão foi publicada ao mesmo tempo. Recarregue e revise."
/** Evento no canal `private-integration-landing` (payload `{ versao }`). */
export const LANDING_PUBLISHED_EVENT = "landing-published"

export interface LandingVersionSummary {
    versao: number
    publicadoEm: string
    publicadoPor: string
    publicadoPorNome: string | null
    notas: string
}

export interface LandingVersionDto<C = unknown> extends LandingVersionSummary {
    conteudo: C
}

export interface LandingOverviewDto<C = unknown> {
    /** `null` sem publicação: a página usa o conteúdo de fábrica. */
    vigente: LandingVersionDto<C> | null
    historico: LandingVersionSummary[]
}

/** Publicação de uma nova versão: o conteúdo inteiro (schema do app) e o resumo das mudanças. */
export function landingPublishSchemaFor<S extends ZodType>(contentSchema: S, notesMax: number = LANDING_NOTES_MAX) {
    return z.strictObject({
        conteudo: contentSchema,
        notas: z.string().trim().max(notesMax, `Use no máximo ${notesMax} caracteres`).default(""),
    })
}

/** Mesmo conteúdo? Comparação estável depois do schema (chaves sempre na mesma ordem e textos já sem espaços). */
export function sameContentBySchema(schema: ZodType, a: unknown, b: unknown): boolean {
    const left = schema.safeParse(a)
    const right = schema.safeParse(b)
    if (!left.success || !right.success) return false
    return JSON.stringify(left.data) === JSON.stringify(right.data)
}

export function landingIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: LANDING_INTEGRATION_ID,
        name: "Landing Page",
        description: "Conteúdo da página de apresentação, com versões publicadas e histórico",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [],
        secretFields: [],
        ...overrides,
    })
}
