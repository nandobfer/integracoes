import { z } from "zod"
import type { IntegrationsActor } from "../../server/runtime"
import { DomainError } from "../../server/services"
import { LEGAL_NOTES_MAX, LEGAL_TEXT_MAX } from "./constants"
import { LEGAL_AI_SESSION_ID_PATTERN, legalAiProposalInputSchema, type LegalAiSessionDto } from "./ai-contract"
import { legalAiGuide } from "./ai-instructions"
import {
    discardLegalAiSession,
    getLegalOverview,
    getLegalVersion,
    openLegalAiExternalSession,
    ownLegalAiSession,
    proposeLegalAiExternally,
    publishLegalAiSession,
    toLegalAiSessionDto,
} from "./server"

/**
 * Ferramentas dos Termos e privacidade para clientes MCP (SOMENTE servidor, sem transporte; MON-13). Decisão do dono
 * (01/12/2026): o MCP NÃO conversa com o Redator de termos da tela. A IA externa recebe o guia da entrevista (as mesmas
 * instruções, temas e contratos do agente), entrevista a pessoa na própria conversa e propõe; publicar pede aprovação
 * humana (`destructiveHint`) e só vale sem pendências. Nenhuma ferramenta cria acesso nem muda a configuração do agente.
 */

export interface TermosAbilities {
    ver: boolean
    propor: boolean
    publicar: boolean
}
export type TermosAbility = keyof TermosAbilities

export const TERMOS_ABILITY_MESSAGES: Record<TermosAbility, string> = {
    ver: "Sem permissão para ver os termos.",
    propor: "Sem permissão para propor uma nova versão dos termos.",
    publicar: "Sem permissão para publicar os termos.",
}

export interface TermosMcpContext {
    actor: IntegrationsActor
    abilities: TermosAbilities
}

export interface TermosMcpAnnotations {
    readOnlyHint?: boolean
    destructiveHint?: boolean
    idempotentHint?: boolean
    openWorldHint?: boolean
}

export interface TermosMcpTool {
    name: string
    title: string
    description: string
    ability: TermosAbility
    annotations: TermosMcpAnnotations
    input: z.ZodType
    run(input: unknown, ctx: TermosMcpContext): Promise<unknown>
}

export interface TermosMcpToolDescriptor {
    name: string
    title: string
    description: string
    inputSchema: Record<string, unknown>
    annotations: TermosMcpAnnotations & { title: string }
}

interface ToolDef<S extends z.ZodType> extends Omit<TermosMcpTool, "run" | "input"> {
    input: S
    run(input: z.output<S>, ctx: TermosMcpContext): Promise<unknown>
}

function tool<S extends z.ZodType>(def: ToolDef<S>): TermosMcpTool {
    return { ...def, run: (input, ctx) => def.run(input as z.output<S>, ctx) }
}

const READ: TermosMcpAnnotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const WRITE: TermosMcpAnnotations = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
const DESTRUCTIVE: TermosMcpAnnotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }

const proposalId = z.string({ error: "Proposta inválida" }).regex(LEGAL_AI_SESSION_ID_PATTERN, "Proposta inválida").describe("Id da proposta devolvido por termos_propor")

/** A proposta como o cliente MCP lê (id da proposta = id da conversa no canal MCP). */
function proposalView(session: LegalAiSessionDto) {
    return {
        propostaId: session.id,
        status: session.status,
        revisao: session.revisao,
        versaoBase: session.versaoBase,
        publicavel: session.proposta?.publicavel ?? false,
        motivo: session.proposta?.motivo ?? (session.status === "publicada" ? `Publicada como versão ${session.versaoPublicada}.` : null),
        resumo: session.proposta?.resumo ?? [],
        pendencias: (session.proposta?.pendencias ?? []).map((item) => ({ tema: item.tema, descricao: item.descricao })),
        igualVigente: session.proposta?.igualVigente ?? false,
        versaoPublicada: session.versaoPublicada,
    }
}

function jsonSchema(schema: z.ZodType): Record<string, unknown> {
    try {
        return z.toJSONSchema(schema, { unrepresentable: "any", io: "input" }) as Record<string, unknown>
    } catch {
        return {}
    }
}

export const TERMOS_MCP_TOOLS: readonly TermosMcpTool[] = [
    tool({
        name: "termos_estado",
        title: "Estado dos termos",
        description: "Versão vigente (número, data, quem publicou e notas), as últimas 20 versões do histórico e a sua proposta aberta pelo MCP (se houver).",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, ctx) {
            const overview = await getLegalOverview(20)
            const vigente = overview.vigente ? { versao: overview.vigente.versao, publicadoEm: overview.vigente.publicadoEm, publicadoPor: overview.vigente.publicadoPorNome, notas: overview.vigente.notas } : null
            const aberta = ctx.abilities.propor ? await openLegalAiExternalSession(ctx.actor) : null
            return { vigente, historico: overview.historico.map((item) => ({ versao: item.versao, publicadoEm: item.publicadoEm, publicadoPor: item.publicadoPorNome, notas: item.notas })), propostaAberta: aberta ? proposalView(aberta) : null }
        },
    }),
    tool({
        name: "termos_ler_versao",
        title: "Ler uma versão dos termos",
        description: "Texto completo (Markdown) dos termos de uso e da política de privacidade de uma versão publicada. Sem `versao`, a vigente.",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({ versao: z.number({ error: "Versão inválida" }).int("Versão inválida").min(1, "Versão inválida").optional().describe("Número da versão (padrão: a vigente)") }),
        async run(input) {
            const found = input.versao ? await getLegalVersion(input.versao) : (await getLegalOverview(1)).vigente
            if (!found) throw new DomainError(404, input.versao ? "Versão não encontrada." : "Nenhuma versão publicada ainda.", "NOT_FOUND")
            return { versao: found.versao, publicadoEm: found.publicadoEm, publicadoPor: found.publicadoPorNome, notas: found.notas, termosDeUso: found.termosDeUso, politicaPrivacidade: found.politicaPrivacidade }
        },
    }),
    tool({
        name: "termos_guia_da_entrevista",
        title: "Guia da entrevista dos termos",
        description: "As instruções do Redator de termos (papel, tom, limites), os temas da entrevista e os contratos da pergunta, da resposta e da proposta. Siga-o para entrevistar a pessoa antes de propor.",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({}),
        async run() {
            return legalAiGuide()
        },
    }),
    tool({
        name: "termos_propor",
        title: "Propor nova versão dos termos",
        description: `Grava a sua proposta (substitui a anterior aberta): os dois textos completos em Markdown (até ${LEGAL_TEXT_MAX.toLocaleString("pt-BR")} caracteres cada), o resumo das mudanças e as pendências (todo "Não sei"). Proposta com pendência não pode ser publicada. Nada vai ao ar aqui.`,
        ability: "propor",
        annotations: WRITE,
        input: legalAiProposalInputSchema,
        async run(input, ctx) {
            return proposalView(await proposeLegalAiExternally(ctx.actor, input))
        },
    }),
    tool({
        name: "termos_ver_proposta",
        title: "Ver a proposta dos termos",
        description: "A sua proposta pelo MCP: textos, resumo, pendências, revisão e se pode ser publicada (com o motivo quando não pode).",
        ability: "propor",
        annotations: READ,
        input: z.strictObject({ propostaId: proposalId }),
        async run(input, ctx) {
            const session = toLegalAiSessionDto(await ownLegalAiSession(ctx.actor, input.propostaId, "mcp"))
            return { ...proposalView(session), termosDeUso: session.proposta?.termosDeUso ?? null, politicaPrivacidade: session.proposta?.politicaPrivacidade ?? null }
        },
    }),
    tool({
        name: "termos_publicar_proposta",
        title: "Publicar a proposta dos termos",
        description: `Publica a proposta como nova versão (todos precisarão aceitá-la). Exige a \`revisao\` lida por último, nenhuma pendência, texto diferente da vigente e a vigente ainda ser a base da proposta. \`notas\`: resumo das mudanças no histórico (até ${LEGAL_NOTES_MAX} caracteres).`,
        ability: "publicar",
        annotations: DESTRUCTIVE,
        input: z.strictObject({
            propostaId: proposalId,
            revisao: z.number({ error: "Revisão inválida" }).int("Revisão inválida").min(1, "Revisão inválida").describe("Revisão da proposta (de termos_propor ou termos_ver_proposta)"),
            notas: z.string().trim().max(LEGAL_NOTES_MAX, `Use no máximo ${LEGAL_NOTES_MAX} caracteres`).optional(),
        }),
        async run(input, ctx) {
            const { versao, sessao } = await publishLegalAiSession(ctx.actor, input.propostaId, { revisao: input.revisao, notas: input.notas ?? "" }, "mcp")
            return { versao, proposta: proposalView(sessao) }
        },
    }),
    tool({
        name: "termos_descartar_proposta",
        title: "Descartar a proposta dos termos",
        description: "Descarta a sua proposta aberta. Nenhuma versão é gravada.",
        ability: "propor",
        annotations: WRITE,
        input: z.strictObject({ propostaId: proposalId }),
        async run(input, ctx) {
            return discardLegalAiSession(ctx.actor, input.propostaId, "mcp")
        },
    }),
]

/** A capacidade vale para esta credencial? Publicar exige também propor (a proposta é da própria credencial). */
export function termosAbilityAllowed(abilities: TermosAbilities, ability: TermosAbility): boolean {
    if (ability === "publicar") return abilities.publicar && abilities.propor
    if (ability === "ver") return abilities.ver || abilities.propor || abilities.publicar
    return abilities[ability]
}

export function termosMcpToolsFor(abilities: TermosAbilities): TermosMcpTool[] {
    return TERMOS_MCP_TOOLS.filter((entry) => termosAbilityAllowed(abilities, entry.ability))
}

/** Descritores para `tools/list` (JSON Schema da ENTRADA, conversão explícita, e anotações). */
export function termosMcpToolList(abilities: TermosAbilities): TermosMcpToolDescriptor[] {
    return termosMcpToolsFor(abilities).map((entry) => ({
        name: entry.name,
        title: entry.title,
        description: entry.description,
        inputSchema: jsonSchema(entry.input),
        annotations: { title: entry.title, ...entry.annotations },
    }))
}

/** Executa: confere a capacidade DE NOVO (404/403), valida a entrada (400) e chama a mesma função da tela. */
export async function runTermosMcpTool(name: string, input: unknown, ctx: TermosMcpContext): Promise<unknown> {
    const entry = TERMOS_MCP_TOOLS.find((item) => item.name === name)
    if (!entry) throw new DomainError(404, `Ferramenta desconhecida: ${name}`, "NOT_FOUND")
    if (!termosAbilityAllowed(ctx.abilities, entry.ability)) throw new DomainError(403, TERMOS_ABILITY_MESSAGES[entry.ability], "FORBIDDEN")
    const parsed = entry.input.safeParse(input ?? {})
    if (!parsed.success) {
        const issue = parsed.error.issues[0]
        throw new DomainError(400, issue ? (issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message) : "Entrada inválida", "VALIDATION_ERROR", parsed.error.issues.slice(0, 10))
    }
    return entry.run(parsed.data, ctx)
}
