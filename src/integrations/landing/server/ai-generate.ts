import { z } from "zod"
import { DomainError } from "../../../server/services"
import type { LandingBlock, LandingDocument, LandingKitModel } from "../document/definition"
import { LANDING_BLOCK_MOTION_FIELDS, LANDING_MOTION_NONE, LANDING_SECTION_SEQUENCES, LANDING_SECTION_TRIGGERS } from "../document/definition"
import { findBlock, motionEffectsFor, sectionLabel } from "../document/rules"
import { LANDING_FONT_WEIGHTS, LANDING_LINE_HEIGHTS, LANDING_TEXT_ALIGNS, LANDING_TEXT_SIZES } from "../document/tokens"
import type { LandingAiAgentSettings } from "../editor-contract"

/**
 * Geração dos agentes da Landing Page (SOMENTE servidor): monta as instruções e o contexto, roda a corrente de modelos
 * da configuração do agente (principal + reservas) pelo core de IA da biblioteca e lê a resposta em JSON. O consumo
 * fica registrado na origem do agente. Testes injetam `generate`.
 */

export interface LandingAiFile {
    nome: string
    tipo: string
    /** Imagens e PDF vão como partes da mensagem; texto vai no próprio pedido. */
    data: Uint8Array
}

export interface LandingAiGenerateInput {
    agentKey: string
    settings: LandingAiAgentSettings
    instructions: string
    prompt: string
    files: LandingAiFile[]
    signal: AbortSignal
    subject: string
}

export type LandingAiGenerate = (input: LandingAiGenerateInput) => Promise<string>

/** O modelo lê imagens/PDF? (`null` = não se sabe; deixa tentar). */
async function modelReads(provider: string, model: string, kind: "image" | "pdf", signal: AbortSignal): Promise<boolean | null> {
    if (provider === "deepseek" || provider === "jev") return false
    if (provider === "opencode-go") {
        const { opencodeGoModelInputs } = await import("../../ia/ai/opencode-go")
        const inputs = await opencodeGoModelInputs(model, signal)
        return inputs ? inputs.includes(kind) : null
    }
    if (provider === "anthropic" || provider === "openai" || provider === "gemini" || provider === "vercel-gateway") return true
    return null
}

/** Recusa ANTES de gerar o que o modelo não lê (imagem ou PDF). */
export async function assertModelReadsFiles(settings: LandingAiAgentSettings, files: readonly Pick<LandingAiFile, "tipo">[], signal: AbortSignal): Promise<void> {
    if (!settings.provider || !settings.model) return
    if (files.some((file) => file.tipo.startsWith("image/")) && (await modelReads(settings.provider, settings.model, "image", signal)) === false) throw new DomainError(400, "O modelo escolhido para o agente não lê imagens. Remova as imagens ou troque o modelo em Integrações › Agentes.", "AI_MODEL_NO_IMAGES")
    if (files.some((file) => file.tipo === "application/pdf") && (await modelReads(settings.provider, settings.model, "pdf", signal)) === false) throw new DomainError(400, "O modelo escolhido para o agente não lê PDF. Remova o PDF ou troque o modelo em Integrações › Agentes.", "AI_MODEL_NO_PDF")
}

/** Geração padrão: corrente de modelos + `streamAi` (texto inteiro), com o consumo registrado. */
export const defaultLandingAiGenerate: LandingAiGenerate = async (input) => {
    const { streamAi } = await import("../../ia/ai/stream")
    const { modelChainOf, runModelChain } = await import("../../ia/agents/index")
    const settings = input.settings
    if (!settings.provider || !settings.model) throw new DomainError(409, "Escolha o provedor e o modelo do agente em Integrações › Agentes.", "AI_NOT_CONFIGURED")
    const chain = modelChainOf({ model: settings.model, variant: settings.variant }, settings.fallbacks)
    const run = await runModelChain(
        chain,
        async (choice) => {
            let text = ""
            let error: string | null = null
            for await (const event of streamAi({
                provider: settings.provider as never,
                model: choice.model!,
                variant: choice.variant ?? null,
                agent: settings.agent,
                temperature: settings.temperature,
                maxOutputTokens: settings.maxOutputTokens,
                instructions: input.instructions,
                prompt: input.prompt,
                files: input.files.filter((file) => file.tipo.startsWith("image/") || file.tipo === "application/pdf").map((file) => ({ data: file.data, mediaType: file.tipo, filename: file.nome })),
                signal: input.signal,
                title: "Landing Page",
                consumption: { origin: input.agentKey, subject: input.subject },
            })) {
                if (event.type === "delta") text += event.text
                else if (event.type === "error") error = event.message
            }
            return { text, error }
        },
        { signal: input.signal, shouldFallback: (result) => Boolean(result.error), reason: (result) => result.error },
    )
    if (run.result.error) throw new DomainError(502, `A IA não respondeu: ${run.result.error}`, "AI_FAILED")
    return run.result.text
}

/** Primeiro objeto JSON da resposta (aceita cercas de código e texto em volta). */
export function parseJsonAnswer(text: string): unknown {
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
    const body = (fenced?.[1] ?? text).trim()
    const start = body.indexOf("{")
    const end = body.lastIndexOf("}")
    if (start < 0 || end <= start) throw new DomainError(502, "A IA não devolveu uma resposta no formato esperado. Tente de novo.", "AI_INVALID_ANSWER")
    try {
        return JSON.parse(body.slice(start, end + 1))
    } catch {
        throw new DomainError(502, "A IA não devolveu uma resposta no formato esperado. Tente de novo.", "AI_INVALID_ANSWER")
    }
}

// ── Contexto e instruções ─────────────────────────────────────────────────────

export function jsonSchemaOf(schema: unknown): unknown {
    try {
        return z.toJSONSchema(schema as z.ZodType, { unrepresentable: "any" })
    } catch {
        return {}
    }
}

/** Resumo da página: seções e blocos com o texto principal (para o agente entender o todo sem o documento inteiro). */
export function pageSummary(model: LandingKitModel, doc: LandingDocument): unknown {
    const short = (block: LandingBlock) => {
        const text = Object.values(block.conteudo).find((value) => typeof value === "string" && value.trim()) as string | undefined
        return text ? text.slice(0, 160) : null
    }
    return {
        seo: doc.seo,
        secoes: doc.secoes.map((section) => ({
            id: section.id,
            tipo: section.tipo,
            nome: sectionLabel(model, section),
            visivel: section.visivel,
            ...(model.movimentos ? { movimento: section.movimento ?? null, detalhesAnimados: model.secoes[section.tipo]?.movimento?.detalhes ?? null } : {}),
            blocos: section.blocos.map((block) => ({ id: block.id, tipo: block.tipo, origem: block.origem, texto: short(block), ...(model.movimentos && block.movimento ? { movimento: block.movimento } : {}) })),
        })),
        ...(model.movimentos ? { movimento: doc.movimento ?? null } : {}),
    }
}

/** Catálogo de movimento para os agentes (só com `movimentos` no kit). */
function motionContext(model: LandingKitModel): unknown {
    const catalog = model.movimentos
    if (!catalog) return undefined
    const effects = (list: typeof catalog.entradas) => list.map((effect) => ({ token: effect.token, nome: effect.label, blocos: effect.blocos ?? "qualquer" }))
    return {
        camposDoBloco: LANDING_BLOCK_MOTION_FIELDS,
        entradas: effects(catalog.entradas),
        interacoes: effects(catalog.interacoes),
        lacos: effects(catalog.lacos),
        duracoes: catalog.duracoes,
        atrasos: catalog.atrasos,
        intervalos: catalog.intervalos,
        gatilhosDaSecao: LANDING_SECTION_TRIGGERS,
        sequenciasDaSecao: LANDING_SECTION_SEQUENCES,
        desligar: LANDING_MOTION_NONE,
        regras: catalog.regras ?? [],
    }
}

export function tokensContext(model: LandingKitModel): unknown {
    return {
        espacamentos: model.espacamentos.map((step) => ({ token: step.token, px: step.px })),
        cores: model.cores,
        fontes: model.fontes,
        pesos: LANDING_FONT_WEIGHTS,
        tamanhos: LANDING_TEXT_SIZES,
        alturasDeLinha: LANDING_LINE_HEIGHTS,
        alinhamentos: LANDING_TEXT_ALIGNS,
        ...(model.movimentos ? { movimento: motionContext(model) } : {}),
    }
}

const COMMON_RULES = `Regras que você NUNCA quebra:
- Responda SOMENTE com um objeto JSON válido, sem texto fora dele.
- Textos em português do Brasil, próximos, claros e profissionais. Não prometa resultados nem invente clientes, depoimentos, números, estatísticas ou método proprietário.
- Estilo e espaçamento só com os tokens informados (escala de espaçamento, cores da paleta do tema, fontes, pesos, tamanhos, alturas de linha e alinhamentos); \`null\` = padrão do componente. Nada de cor em hexadecimal nem valor livre.
- Movimento (animações) só quando houver \`tokens.movimento\` e só com os valores dele: \`null\` = padrão do componente; "nenhuma" tira o efeito. Mexa no movimento só quando o pedido falar de animação, movimento, entrada ou efeito.
- Mantenha o mesmo \`id\` do bloco. Itens de listas mantêm os ids que já têm; itens novos ganham ids curtos com letras, números, hífen ou sublinhado.
- HTML de slot (tipo "slot") é HTML com classes do Tailwind, sem script, sem atributos on…, sem iframe, sem object/embed e sem links javascript:.`

export function blockDesignerInstructions(extra: string, appContext: string | null): string {
    return [
        "Você é o Designer de bloco do editor da página de apresentação. Você recebe UM elemento (bloco) da página, o pedido de uma pessoa e devolve o bloco alterado.",
        COMMON_RULES,
        `Formato da resposta:
- Bloco alterado: {"bloco": { ...o bloco completo, no mesmo formato do bloco atual... }}
- Se o pedido não cabe nas regras (ou exige algo que o tipo de bloco não tem), recuse e sugira: {"recusa": "motivo curto", "alternativa": "o que dá para fazer"}
- Só troque o tipo para "slot" quando o pedido não couber no tipo atual; nesse caso o conteúdo do slot é {"nome": "...", "html": "..."}.`,
        appContext ? `Sobre a marca e o site:\n${appContext}` : "",
        extra ? `Instruções do dono do site:\n${extra}` : "",
    ]
        .filter(Boolean)
        .join("\n\n")
}

export function pageDesignerInstructions(extra: string, appContext: string | null): string {
    return [
        "Você é o Designer da página do editor da página de apresentação. Você conversa com a pessoa sobre a página inteira e PLANEJA as mudanças; cada elemento depois é desenhado pelo Designer de bloco a partir da sua instrução.",
        COMMON_RULES,
        `Formato da resposta:
{"resposta": "o que você vai fazer, em 1 a 3 frases, para a pessoa",
 "alterar": [{"blocoId": "id de um bloco existente", "instrucao": "o que mudar nele"}],
 "criar": [{"secaoId": "id da seção", "indice": 0, "tipo": "tipo de bloco da biblioteca", "instrucao": "o que o bloco novo deve ter"}],
 "remover": ["id de bloco"],
 "movimento": {"pagina": {"ativo": true|false|null, "rolagemSuave": true|false|null}, "secoes": [{"secaoId": "id da seção", "movimento": {"gatilho": ..., "sequencia": ..., "intervalo": ..., "detalhes": ...}}]}}
- "movimento" é opcional: só os campos que mudam, com os valores de tokens.movimento. O movimento de cada bloco é do Designer de bloco: peça na instrução de "alterar".
- Use só ids que existem no resumo da página. Seções obrigatórias e os mínimos das listas não podem ficar de fora.
- Blocos com origem "ia" já foram desenhados pela IA: só mexa neles se o pedido citar o elemento.
- Sem nada a mudar, devolva listas vazias e explique na resposta.`,
        appContext ? `Sobre a marca e o site:\n${appContext}` : "",
        extra ? `Instruções do dono do site:\n${extra}` : "",
    ]
        .filter(Boolean)
        .join("\n\n")
}

export function blockDesignerPrompt(input: { model: LandingKitModel; doc: LandingDocument; block: LandingBlock; pedido: string; textFiles: { nome: string; texto: string }[] }): string {
    const found = findBlock(input.doc, input.block.id)
    const type = input.model.blocos[input.block.tipo]
    return JSON.stringify(
        {
            pedido: input.pedido,
            tipo: {
                id: input.block.tipo,
                nome: type?.label ?? input.block.tipo,
                descricao: type?.descricao ?? "",
                aceitaEstilo: Boolean(type?.estilo),
                conteudo: jsonSchemaOf(type?.schema),
                ...(input.model.movimentos
                    ? {
                          movimento: {
                              entradas: type?.movimento?.entrada === false ? [] : motionEffectsFor(input.model.movimentos.entradas, input.block.tipo).map((effect) => effect.token),
                              interacoes: type?.movimento?.interacao ? motionEffectsFor(input.model.movimentos.interacoes, input.block.tipo).map((effect) => effect.token) : [],
                              lacos: type?.movimento?.laco ? motionEffectsFor(input.model.movimentos.lacos, input.block.tipo).map((effect) => effect.token) : [],
                              detalhes: type?.movimento?.detalhes ?? null,
                          },
                      }
                    : {}),
            },
            slot: { conteudo: jsonSchemaOf(input.model.blocos.slot?.schema) },
            blocoAtual: input.block,
            secao: found ? { id: found.section.id, tipo: found.section.tipo, nome: sectionLabel(input.model, found.section), arranjo: found.section.layout.modo } : null,
            pagina: pageSummary(input.model, input.doc),
            tokens: tokensContext(input.model),
            anexosDeTexto: input.textFiles,
        },
        null,
        1,
    )
}

/** Rodada de correção do Designer de bloco: o pedido original, a resposta recusada e o motivo da recusa. */
export function blockDesignerRepairPrompt(prompt: string, answer: string, reason: string): string {
    return [
        prompt,
        `Sua resposta anterior foi recusada pelo editor: ${reason}`,
        `Resposta anterior:\n${answer.slice(0, 20_000)}`,
        'Corrija e devolva de novo SOMENTE o JSON no formato pedido ({"bloco": {...}} com o bloco completo, só com as chaves do bloco atual, ou {"recusa": ..., "alternativa": ...}).',
    ].join("\n\n")
}

export function pageDesignerPrompt(input: { model: LandingKitModel; doc: LandingDocument; current: LandingDocument; pedido: string; conversa: { papel: string; texto: string }[]; textFiles: { nome: string; texto: string }[] }): string {
    const library = Object.values(input.model.blocos)
        .filter((type) => type.novo)
        .map((type) => ({ tipo: type.tipo, nome: type.label, descricao: type.descricao, secoes: type.secoes ?? "qualquer" }))
    return JSON.stringify(
        {
            pedido: input.pedido,
            conversaAnterior: input.conversa.slice(-10),
            rascunho: pageSummary(input.model, input.doc),
            versaoNoAr: pageSummary(input.model, input.current),
            biblioteca: library,
            secoesObrigatorias: Object.values(input.model.secoes).filter((type) => type.obrigatoria).map((type) => type.tipo),
            ...(input.model.movimentos ? { tokens: { movimento: motionContext(input.model) } } : {}),
            anexosDeTexto: input.textFiles,
        },
        null,
        1,
    )
}

export const blockAnswerSchema = z.union([z.object({ bloco: z.record(z.string(), z.unknown()) }), z.object({ recusa: z.string().min(1).max(600), alternativa: z.string().max(600).nullable().optional() })])

export const pageAnswerSchema = z.object({
    resposta: z.string().max(2000),
    alterar: z.array(z.object({ blocoId: z.string(), instrucao: z.string().max(1000) })).max(30),
    criar: z.array(z.object({ secaoId: z.string(), indice: z.number().int().min(0), tipo: z.string(), instrucao: z.string().max(1000) })).max(15),
    remover: z.array(z.string()).max(30),
    movimento: z
        .object({
            pagina: z.record(z.string(), z.unknown()).nullable().optional(),
            secoes: z.array(z.object({ secaoId: z.string(), movimento: z.record(z.string(), z.unknown()) })).max(30).optional(),
        })
        .nullable()
        .optional(),
})
