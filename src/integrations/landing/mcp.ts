import { z } from "zod"
import type { IntegrationsActor } from "../../server/runtime"
import { DomainError } from "../../server/services"
import { LANDING_BLOCK_MOTION_FIELDS, LANDING_MOTION_NONE, LANDING_PAGE_MOTION_FIELDS, LANDING_SECTION_MOTION_FIELDS, LANDING_SECTION_SEQUENCES, LANDING_SECTION_TRIGGERS, type LandingDocument, type LandingFieldDef, type LandingKitModel } from "./document/definition"
import { createLandingBlock } from "./document/factory"
import { landingOpSchema, landingOpsSchema } from "./document/ops"
import { blockAllowedIn, findBlock, findSection, landingDocumentWarnings } from "./document/rules"
import { firstIssueMessage } from "./document/schema"
import { LANDING_COLUMNS, LANDING_LAYOUT_MODES } from "./document/tokens"
import {
    LANDING_ABILITY_MESSAGES,
    LANDING_AI_MAX_ATTACHMENTS,
    LANDING_AI_REQUEST_MAX,
    LANDING_PUBLISH_NOTES_MAX,
    type LandingAbilities,
} from "./editor-contract"
import {
    applyLandingProposal,
    assertUnlocked,
    discardLandingDraft,
    discardLandingProposal,
    getLandingDraft,
    getLandingVersion,
    getProposal,
    landingAiAvailability,
    landingConversation,
    landingDraftSummary,
    landingEditorDeps,
    landingEditorState,
    listLandingLocks,
    listOpenProposals,
    patchLandingDraft,
    publishLandingDraft,
    requestBlockDesign,
    requestPageDesign,
    restoreLandingDraft,
    sanitizeDocumentSlots,
    touchLandingProposal,
    undoLandingProposal,
    uploadLandingFile,
    type LandingEditorDeps,
} from "./server"
import { tokensContext } from "./server/ai-generate"

/**
 * Ferramentas do editor da Landing Page para clientes MCP (SOMENTE servidor, sem transporte): as mesmas funções da tela
 * e dos agentes de IA (rascunho por operações, travas, publicação do rascunho gravado, Designer de bloco e Designer da
 * página). O app monta o servidor MCP, autentica e passa quem age (`actor`), o que pode (`abilities`) e a sessão das
 * travas (`clientId`). Nenhuma ferramenta cria acesso (token, conexão, perfil) nem muda a configuração dos agentes.
 */

export type LandingAbility = keyof LandingAbilities

export interface LandingMcpContext {
    actor: IntegrationsActor
    abilities: LandingAbilities
    /** Sessão das travas do cliente MCP (`LANDING_CLIENT_ID_PATTERN`). */
    clientId: string
}

export interface LandingMcpAnnotations {
    readOnlyHint?: boolean
    destructiveHint?: boolean
    idempotentHint?: boolean
    openWorldHint?: boolean
}

export interface LandingMcpTool {
    name: string
    title: string
    description: string
    ability: LandingAbility
    annotations: LandingMcpAnnotations
    input: z.ZodType
    run(input: unknown, ctx: LandingMcpContext & { deps: LandingEditorDeps }): Promise<unknown>
}

export interface LandingMcpToolDescriptor {
    name: string
    title: string
    description: string
    inputSchema: Record<string, unknown>
    annotations: LandingMcpAnnotations & { title: string }
}

/** Prazo em que o servidor mantém as travas de uma proposta pedida pelo MCP sem nova interação. */
export const LANDING_MCP_KEEPALIVE_MS = 5 * 60_000
/** Espera máxima de `landing_ver_proposta`. */
export const LANDING_MCP_MAX_WAIT_SECONDS = 25

const MB = 1024 * 1024
const base64Max = (bytes: number) => Math.ceil((bytes * 4) / 3) + 4

const blockId = z.string({ error: "Elemento inválido" }).regex(/^[A-Za-z0-9_-]{2,60}$/, "Elemento inválido")
const proposalId = z.string({ error: "Proposta inválida" }).regex(/^[a-f0-9]{32}$/, "Proposta inválida")
const fileId = z.string().regex(/^[a-f0-9]{32}$/, "Anexo inválido")
const revision = z.number({ error: "Revisão inválida" }).int("Revisão inválida").min(0, "Revisão inválida")
const request = z.string({ error: "Descreva o que deve mudar" }).trim().min(3, "Descreva o que deve mudar").max(LANDING_AI_REQUEST_MAX, `Use no máximo ${LANDING_AI_REQUEST_MAX} caracteres`)
const attachments = z.array(fileId).max(LANDING_AI_MAX_ATTACHMENTS, `Envie no máximo ${LANDING_AI_MAX_ATTACHMENTS} anexos por pedido`).optional()
const fileInput = (maxBytes: number) =>
    z.strictObject({
        nome: z.string({ error: "Informe o nome do arquivo" }).trim().min(1, "Informe o nome do arquivo").max(200),
        tipo: z.string({ error: "Informe o tipo do arquivo" }).trim().min(3).max(120).describe("Tipo MIME (ex.: image/png, application/pdf)"),
        base64: z.string({ error: "Envie o conteúdo em base64" }).min(4, "O arquivo está vazio.").max(base64Max(maxBytes), `O arquivo pode ter no máximo ${Math.round(maxBytes / MB)} MB.`).describe("Conteúdo do arquivo em base64 (sem o prefixo data:)"),
    })

type Ctx = LandingMcpContext & { deps: LandingEditorDeps }

interface ToolDef<S extends z.ZodType> {
    name: string
    title: string
    description: string
    ability: LandingAbility
    annotations: LandingMcpAnnotations
    input: S
    run(input: z.output<S>, ctx: Ctx): Promise<unknown>
}

function tool<S extends z.ZodType>(def: ToolDef<S>): LandingMcpTool {
    return { ...def, run: (input, ctx) => def.run(input as z.output<S>, ctx) }
}

const READ: LandingMcpAnnotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const WRITE: LandingMcpAnnotations = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
const DESTRUCTIVE: LandingMcpAnnotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }

function toFile(input: { nome: string; tipo: string; base64: string }): File {
    const clean = input.base64.replace(/^data:[^,]*,/, "").replace(/\s+/g, "")
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new DomainError(400, "O conteúdo não está em base64.", "VALIDATION_ERROR")
    const body = Buffer.from(clean, "base64")
    if (!body.length) throw new DomainError(400, "O arquivo está vazio.", "FILE_REFUSED")
    return new File([new Uint8Array(body)], input.nome, { type: input.tipo })
}

function summarizeField(field: LandingFieldDef): Record<string, unknown> {
    const base: Record<string, unknown> = { caminho: field.path, nome: field.label, tipo: field.kind }
    if (field.kind === "texto" || field.kind === "url" || field.kind === "destino") base.max = field.max
    if (field.kind === "destino") base.formato = "\"#<id da seção>\" para uma seção da página, ou https://…, /caminho, mailto: ou tel:"
    if (field.kind === "tamanho") {
        base.formato = "{ base, lg } com um token de `opcoes` em cada (null = padrão do componente)"
        base.opcoes = field.opcoes.map((option) => ({ token: option.token, nome: option.label }))
        if (field.opcoesPorSecao) base.opcoesPorSecao = field.opcoesPorSecao
    }
    if (field.kind === "texto") base.multilinha = Boolean(field.multilinha)
    if (field.kind === "selecao") base.opcoes = field.opcoes.map((option) => option.valor)
    if (field.kind === "lista") {
        base.min = field.min
        base.max = field.max
        base.campos = field.campos.map(summarizeField)
        base.exemploItem = field.novoItem()
    }
    return base
}

function jsonSchema(schema: unknown, io: "input" | "output" = "output"): Record<string, unknown> {
    try {
        return z.toJSONSchema(schema as z.ZodType, { unrepresentable: "any", io }) as Record<string, unknown>
    } catch {
        return {}
    }
}

/** O kit do editor explicado para um agente: seções, blocos (com o schema do conteúdo), tokens, limites e operações. */
export function landingEditorGuide(model: LandingKitModel): Record<string, unknown> {
    return {
        fluxo: [
            "1. landing_estado: capacidades, versão vigente e a revisão do rascunho.",
            "2. landing_ler_rascunho: o documento (ids das seções e dos blocos).",
            "3. landing_editar_rascunho: uma ou mais operações (veja `operacoes`). Cada chamada grava no rascunho compartilhado, que as pessoas veem no editor na hora.",
            "4. landing_resumo_para_publicar e landing_conferir_estilo: o que vai mudar e se as classes dos slots existem.",
            "5. landing_publicar: publica o rascunho GRAVADO (passe a revisão lida por último).",
            "Pedir aos agentes: landing_pedir_designer_de_bloco ou landing_pedir_designer_da_pagina → landing_ver_proposta (com aguardarSegundos) → landing_aplicar_proposta ou landing_descartar_proposta.",
        ],
        documento: {
            explicacao: `Documento schemaVersion 2: seo { titulo, descricao } e secoes[]${model.movimentos ? " (e movimento, opcional)" : ""}. Cada seção tem id, tipo, visivel, rotuloMenu, layout { modo, colunas }, espacamento { topo, base, gap }${model.movimentos ? ", movimento (opcional)" : ""} e blocos[]. Cada bloco tem id, tipo, origem, conteudo, estilo, espacamento { antes, depois }${model.movimentos ? ", colunas e movimento (opcional)" : " e colunas"}.`,
            ...(model.menu ? { menu: `O menu do topo é a lista \`${model.menu.campo}\` do bloco "${model.menu.bloco}": edite, adicione e remova itens nela (set-field). Item que aponta para uma seção escondida ou que não existe não aparece na página.` } : {}),
            responsivo: "Valores responsivos são { base, lg }: base = celular (e o padrão), lg = desktop. null = padrão do componente.",
            origem: "origem \"ia\" marca blocos gerados pelos agentes; \"pessoa\" para os criados por você.",
        },
        operacoes: {
            schema: jsonSchema(landingOpSchema, "input"),
            caminhos: "Em set-field, `campo` é o caminho dentro do conteúdo do bloco (ex.: \"titulo\"); itens de listas são achados pelo id: \"itens.#<idDoItem>.texto\".",
            exemplos: [
                { op: "set-field", bloco: "inicio-titulo", campo: "texto", valor: "Novo título" },
                { op: "set-style", bloco: "inicio-titulo", campo: "tamanho", valor: { base: "3xl", lg: "5xl" } },
                { op: "set-section", secao: "inicio", campo: "espacamento.topo", valor: { base: null, lg: "600" } },
                { op: "insert-block", secao: "<id da seção>", indice: 0, bloco: "<exemploNovo do tipo de bloco, com origem \"pessoa\">" },
                { op: "move-block", bloco: "<id>", secao: "<id da seção>", indice: 1 },
                { op: "remove-block", bloco: "<id>" },
                { op: "set-seo", campo: "titulo", valor: "Título da página" },
                ...(model.movimentos
                    ? [
                          { op: "set-motion", alvo: "bloco", id: "<id do bloco>", campo: "entrada", valor: model.movimentos.entradas[0]?.token ?? "nenhuma" },
                          { op: "set-motion", alvo: "secao", id: "<id da seção>", campo: "sequencia", valor: "juntos" },
                          { op: "set-motion", alvo: "pagina", campo: "ativo", valor: false },
                      ]
                    : []),
            ],
        },
        ...(model.movimentos ? { movimento: motionGuide(model) } : {}),
        secoes: Object.values(model.secoes).map((section) => ({
            tipo: section.tipo,
            nome: section.label,
            descricao: section.descricao,
            obrigatoria: Boolean(section.obrigatoria),
            posicao: section.posicao ?? null,
            unica: Boolean(section.unica),
            menu: Boolean(section.menu),
            ...(model.movimentos ? { detalhesAnimados: section.movimento?.detalhes ?? null } : {}),
            blocosAceitos: Object.keys(model.blocos).filter((type) => blockAllowedIn(model, section.tipo, type)),
            exemploNova: section.nova(),
        })),
        blocos: Object.values(model.blocos).map((block) => ({
            tipo: block.tipo,
            nome: block.label,
            descricao: block.descricao,
            aceitaEstilo: Boolean(block.estilo),
            somenteLeitura: block.somenteLeitura ?? null,
            aviso: block.aviso ?? null,
            unico: Boolean(block.unico),
            ...(model.movimentos ? { movimento: { entrada: block.movimento?.entrada !== false, interacao: Boolean(block.movimento?.interacao), laco: Boolean(block.movimento?.laco), detalhes: block.movimento?.detalhes ?? null } } : {}),
            secoes: block.secoes ?? "qualquer",
            conteudo: jsonSchema(block.schema),
            campos: block.fields.map(summarizeField),
            exemploNovo: block.novo ? createLandingBlock(model, block.tipo, { origem: "pessoa" }) : null,
        })),
        tokens: { ...(tokensContext(model) as Record<string, unknown>), colunas: LANDING_COLUMNS, arranjos: LANDING_LAYOUT_MODES },
        limites: model.limites,
        regras: [
            "Estilo e espaçamento só com os tokens informados; nada de cor em hexadecimal nem valor livre.",
            "Seções obrigatórias não saem; as de posição fixa ficam sempre no lugar delas (topo primeiro, rodapé por último). Blocos `unico` aparecem no máximo uma vez na página.",
            ...(model.movimentos ? ["Movimento só com os valores de `movimento.catalogo`, pela operação set-motion; null = o padrão do componente; \"nenhuma\" tira o efeito.", ...(model.movimentos.regras ?? [])] : []),
            "HTML de slot é HTML com classes do Tailwind, sem script, sem atributos on…, sem iframe, sem object/embed e sem links javascript:. Confira as classes com landing_conferir_estilo.",
            "Imagens: envie com landing_enviar_imagem e use a URL devolvida no campo de imagem.",
            "Textos em português do Brasil, próximos, claros e profissionais; não prometa resultados nem invente clientes, depoimentos, números ou método proprietário.",
        ],
    }
}

/** Catálogo de movimento para o agente: valores, onde cada efeito cabe e os campos de cada alvo. */
function motionGuide(model: LandingKitModel): Record<string, unknown> {
    const catalog = model.movimentos!
    const effects = (list: typeof catalog.entradas) => list.map((effect) => ({ token: effect.token, nome: effect.label, descricao: effect.descricao ?? null, blocos: effect.blocos ?? "qualquer bloco que aceite o grupo" }))
    return {
        explicacao: "Animações editáveis em três níveis, com set-motion. Página: ativo (false desliga tudo), rolagemSuave. Seção: gatilho, sequencia, intervalo, detalhes. Bloco: entrada, duracao, atraso, detalhes, interacao, laco. Quem pede menos movimento no aparelho sempre vê tudo parado.",
        campos: { pagina: LANDING_PAGE_MOTION_FIELDS, secao: LANDING_SECTION_MOTION_FIELDS, bloco: LANDING_BLOCK_MOTION_FIELDS },
        catalogo: {
            entradas: effects(catalog.entradas),
            interacoes: effects(catalog.interacoes),
            lacos: effects(catalog.lacos),
            duracoes: catalog.duracoes,
            atrasos: catalog.atrasos,
            intervalos: catalog.intervalos,
            gatilhos: LANDING_SECTION_TRIGGERS,
            sequencias: LANDING_SECTION_SEQUENCES,
            nenhum: LANDING_MOTION_NONE,
        },
    }
}

function draftExcerpt(doc: LandingDocument, input: { secaoId?: string; blocoId?: string }): unknown {
    if (input.blocoId) {
        const found = findBlock(doc, input.blocoId)
        if (!found) throw new DomainError(404, "O elemento não existe no rascunho.", "NOT_FOUND")
        return { secaoId: found.section.id, indice: found.blockIndex, bloco: found.block }
    }
    if (input.secaoId) {
        const found = findSection(doc, input.secaoId)
        if (!found) throw new DomainError(404, "A seção não existe no rascunho.", "NOT_FOUND")
        return { indice: found.index, secao: found.section }
    }
    return doc
}

const WAITING = new Set(["planejando", "aguardando", "gerando"])

export const LANDING_MCP_TOOLS: readonly LandingMcpTool[] = [
    tool({
        name: "landing_estado",
        title: "Estado da página de apresentação",
        description: "Comece por aqui. Mostra o que esta credencial pode fazer, a versão publicada, o histórico de publicações, a revisão e o histórico recente do rascunho, as travas ativas (elementos que outras pessoas estão editando) e se os agentes de IA estão disponíveis.",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, { deps, actor, abilities }) {
            const state = await landingEditorState(deps, actor, abilities)
            const [bloco, pagina] = abilities.ia ? await Promise.all([landingAiAvailability(deps, "bloco"), landingAiAvailability(deps, "pagina")]) : [null, null]
            return {
                capacidades: state.capacidades,
                vigente: state.vigente,
                historico: state.historico.slice(0, 20),
                rascunho: state.rascunho ? { revisao: state.rascunho.revisao, baseVersao: state.rascunho.baseVersao, atualizadoEm: state.rascunho.atualizadoEm, historico: state.rascunho.historico.slice(-10) } : null,
                travas: abilities.editar ? await listLandingLocks(deps) : [],
                agentes: bloco && pagina ? { bloco: { disponivel: bloco.disponivel, motivo: bloco.motivo }, pagina: { disponivel: pagina.disponivel, motivo: pagina.motivo } } : null,
            }
        },
    }),
    tool({
        name: "landing_guia_do_editor",
        title: "Guia do editor",
        description: "Explica como montar e editar a página: tipos de seção (obrigatórias e blocos aceitos), tipos de bloco com o JSON Schema do conteúdo e um exemplo novo, tokens de estilo e espaçamento, o catálogo de movimento (animações), limites, o formato das operações de landing_editar_rascunho e as regras de slot.",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, { deps }) {
            return landingEditorGuide(deps.editor.model)
        },
    }),
    tool({
        name: "landing_ler_versao",
        title: "Ler versão publicada",
        description: "Documento de uma versão publicada. Sem `versao`, a que está no ar (versão 0 = conteúdo de fábrica, sem publicação).",
        ability: "ver",
        annotations: READ,
        input: z.strictObject({ versao: z.number().int().min(1).optional().describe("Número da versão; omita para a vigente") }),
        async run(input, { deps }) {
            if (input.versao === undefined) {
                const current = await deps.current()
                return { versao: current.versao, documento: sanitizeDocumentSlots(current.documento) }
            }
            const version = await getLandingVersion<LandingDocument>(input.versao)
            if (!version) throw new DomainError(404, "Versão não encontrada", "NOT_FOUND")
            return { versao: version.versao, publicadoEm: version.publicadoEm, publicadoPorNome: version.publicadoPorNome, notas: version.notas, documento: version.conteudo }
        },
    }),
    tool({
        name: "landing_ler_rascunho",
        title: "Ler rascunho",
        description: "Rascunho compartilhado (o mesmo da tela do editor): o documento inteiro ou só uma seção (`secaoId`) ou um bloco (`blocoId`), com a revisão atual e o histórico recente.",
        ability: "editar",
        annotations: READ,
        input: z.strictObject({ secaoId: blockId.optional(), blocoId: blockId.optional() }),
        async run(input, { deps, actor }) {
            const draft = await getLandingDraft(deps, actor.id)
            return { revisao: draft.revisao, baseVersao: draft.baseVersao, atualizadoEm: draft.atualizadoEm, historico: draft.historico.slice(-10), conteudo: draftExcerpt(draft.documento, input) }
        },
    }),
    tool({
        name: "landing_editar_rascunho",
        title: "Editar rascunho",
        description: "Aplica operações no rascunho (veja `operacoes` em landing_guia_do_editor): editar campos, estilo, espaçamento e movimento (animações, com set-motion), criar, mover e remover blocos e seções, e o SEO. Tudo passa pelas regras e pelo schema do editor; elemento que outra pessoa está editando é recusado. Devolve a nova revisão e os avisos da página.",
        ability: "editar",
        annotations: WRITE,
        input: z.strictObject({ revisao: revision.describe("Revisão do rascunho lida por último"), operacoes: landingOpsSchema }),
        async run(input, { deps, actor, clientId }) {
            const result = await patchLandingDraft(deps, { revisao: input.revisao, clientId, ops: input.operacoes, confirmar: true }, actor, { guard: (doc, ops) => assertUnlocked(deps, doc, ops, clientId) })
            return { revisao: result.revisao, avisos: landingDocumentWarnings(deps.editor.model, result.documento) }
        },
    }),
    tool({
        name: "landing_resumo_para_publicar",
        title: "Resumo para publicar",
        description: "O que muda do que está no ar para o rascunho, os avisos e o número da próxima versão.",
        ability: "editar",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, { deps, actor }) {
            return landingDraftSummary(deps, actor.id)
        },
    }),
    tool({
        name: "landing_conferir_estilo",
        title: "Conferir estilo",
        description: "Compila o estilo do rascunho e lista as classes dos slots que não geraram estilo (escritas errado ou inexistentes).",
        ability: "editar",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, { deps, actor }) {
            if (!deps.editor.css) return { classesInvalidas: [], aviso: "O estilo do editor não é compilado neste app." }
            const draft = await getLandingDraft(deps, actor.id)
            const css = await deps.editor.css.compile(sanitizeDocumentSlots(draft.documento))
            return { classesInvalidas: css.classesInvalidas, hash: css.hash }
        },
    }),
    tool({
        name: "landing_restaurar_versao",
        title: "Restaurar versão no rascunho",
        description: "Troca o rascunho inteiro pelo documento de uma versão publicada (as pessoas no editor veem a troca).",
        ability: "editar",
        annotations: WRITE,
        input: z.strictObject({ versao: z.number({ error: "Versão inválida" }).int().min(1, "Versão inválida") }),
        async run(input, { deps, actor }) {
            const draft = await restoreLandingDraft(deps, input.versao, actor)
            return { revisao: draft.revisao, baseVersao: draft.baseVersao }
        },
    }),
    tool({
        name: "landing_enviar_imagem",
        title: "Enviar imagem",
        description: "Envia uma imagem (PNG, JPEG, WebP ou GIF, até 10 MB) para usar num bloco. Devolve a URL para o campo de imagem.",
        ability: "editar",
        annotations: WRITE,
        input: fileInput(10 * MB),
        async run(input, { deps, actor }) {
            return uploadLandingFile(deps, { file: toFile(input), finalidade: "imagem" }, actor)
        },
    }),
    tool({
        name: "landing_ia_status",
        title: "Agentes de IA: situação",
        description: "Se o Designer de bloco e o Designer da página estão disponíveis (e o motivo quando não), as propostas abertas desta credencial e a conversa com o Designer da página.",
        ability: "ia",
        annotations: READ,
        input: z.strictObject({}),
        async run(_input, { deps, actor }) {
            const [bloco, pagina, propostas, conversa] = await Promise.all([landingAiAvailability(deps, "bloco"), landingAiAvailability(deps, "pagina"), listOpenProposals(deps, actor.id), landingConversation(deps, actor.id)])
            return { bloco: { disponivel: bloco.disponivel, motivo: bloco.motivo }, pagina: { disponivel: pagina.disponivel, motivo: pagina.motivo }, propostas, conversa }
        },
    }),
    tool({
        name: "landing_enviar_anexo",
        title: "Enviar anexo para a IA",
        description: "Anexo para um pedido aos agentes: imagem (PNG, JPEG, WebP, GIF até 10 MB), PDF (20 MB), TXT, Markdown ou CSV (1 MB), DOCX ou ODT (20 MB, convertidos em PDF). Devolve o id para `anexos`.",
        ability: "ia",
        annotations: WRITE,
        input: fileInput(20 * MB),
        async run(input, { deps, actor }) {
            return uploadLandingFile(deps, { file: toFile(input), finalidade: "anexo" }, actor)
        },
    }),
    tool({
        name: "landing_pedir_designer_de_bloco",
        title: "Pedir ao Designer de bloco",
        description: "Pede ao Designer de bloco para alterar um elemento. O elemento fica travado para a IA e a proposta é gerada em segundo plano: acompanhe com landing_ver_proposta e depois aplique ou descarte. A proposta é mantida enquanto houver interação em até 5 minutos.",
        ability: "ia",
        annotations: WRITE,
        input: z.strictObject({ blocoId: blockId, pedido: request, anexos: attachments }),
        async run(input, { deps, actor, clientId }) {
            return requestBlockDesign(deps, { blocoId: input.blocoId, pedido: input.pedido, anexos: input.anexos ?? [], clientId }, actor, { keepAliveMs: LANDING_MCP_KEEPALIVE_MS })
        },
    }),
    tool({
        name: "landing_pedir_designer_da_pagina",
        title: "Pedir ao Designer da página",
        description: "Conversa com o Designer da página: ele planeja o que alterar, criar e remover e delega cada elemento ao Designer de bloco. Acompanhe com landing_ver_proposta e aplique tudo ou só alguns itens. A proposta é mantida enquanto houver interação em até 5 minutos.",
        ability: "ia",
        annotations: WRITE,
        input: z.strictObject({ pedido: request, anexos: attachments }),
        async run(input, { deps, actor, clientId }) {
            return requestPageDesign(deps, { pedido: input.pedido, anexos: input.anexos ?? [], clientId }, actor, { keepAliveMs: LANDING_MCP_KEEPALIVE_MS })
        },
    }),
    tool({
        name: "landing_ver_proposta",
        title: "Ver proposta da IA",
        description: `Situação de uma proposta (planejando, aguardando, gerando, pronta, erro, aplicada...) com os itens propostos. Com \`aguardarSegundos\` (até ${LANDING_MCP_MAX_WAIT_SECONDS}), espera ela sair de planejando/aguardando/gerando. Cada consulta mantém a proposta viva.`,
        ability: "ia",
        annotations: READ,
        input: z.strictObject({ id: proposalId, aguardarSegundos: z.number().int().min(0).max(LANDING_MCP_MAX_WAIT_SECONDS).optional() }),
        async run(input, { deps, actor }) {
            touchLandingProposal(input.id)
            let proposal = await getProposal(deps, input.id, actor.id)
            const deadline = Date.now() + (input.aguardarSegundos ?? 0) * 1000
            const step = Math.max(5, Math.min(1000, deps.editor.ai?.waitMs ?? 1000))
            while (WAITING.has(proposal.status) && Date.now() < deadline) {
                await new Promise((resolve) => setTimeout(resolve, step))
                touchLandingProposal(input.id)
                proposal = await getProposal(deps, input.id, actor.id)
            }
            return proposal
        },
    }),
    tool({
        name: "landing_aplicar_proposta",
        title: "Aplicar proposta da IA",
        description: "Aplica a proposta pronta no rascunho atual (inteira ou só os `itens` escolhidos, pelos ids dos blocos). Blocos que exigem aceite individual só entram quando listados.",
        ability: "ia",
        annotations: WRITE,
        input: z.strictObject({ id: proposalId, itens: z.array(blockId).max(200).optional() }),
        async run(input, { deps, actor, clientId }) {
            touchLandingProposal(input.id)
            return applyLandingProposal(deps, input.id, { itens: input.itens ?? null, clientId }, actor)
        },
    }),
    tool({
        name: "landing_descartar_proposta",
        title: "Descartar proposta da IA",
        description: "Descarta a proposta (ou cancela a geração com `cancelar`) e solta as travas da IA.",
        ability: "ia",
        annotations: WRITE,
        input: z.strictObject({ id: proposalId, cancelar: z.boolean().optional() }),
        async run(input, { deps, actor }) {
            await discardLandingProposal(deps, input.id, actor, input.cancelar ? "cancelada" : "descartada")
            return { ok: true }
        },
    }),
    tool({
        name: "landing_desfazer_proposta",
        title: "Desfazer proposta aplicada",
        description: "Volta cada bloco da proposta aplicada ao que era antes; bloco que alguém mudou depois é pulado, com aviso.",
        ability: "ia",
        annotations: WRITE,
        input: z.strictObject({ id: proposalId }),
        async run(input, { deps, actor, clientId }) {
            return undoLandingProposal(deps, input.id, clientId, actor)
        },
    }),
    tool({
        name: "landing_publicar",
        title: "Publicar o rascunho",
        description: "Publica o rascunho GRAVADO como nova versão da página no ar. Passe a revisão conferida por último (se o rascunho mudou depois, a publicação é recusada) e um resumo em `notas`. Ação visível para quem visita o site: confirme com a pessoa antes.",
        ability: "publicar",
        annotations: DESTRUCTIVE,
        input: z.strictObject({ revisao: revision, notas: z.string({ error: "Resumo inválido" }).trim().max(LANDING_PUBLISH_NOTES_MAX, `Use no máximo ${LANDING_PUBLISH_NOTES_MAX} caracteres`) }),
        async run(input, { deps, actor }) {
            return publishLandingDraft(deps, { revisao: input.revisao, notas: input.notas }, actor)
        },
    }),
    tool({
        name: "landing_descartar_rascunho",
        title: "Descartar o rascunho",
        description:
            "Joga fora todas as alterações do rascunho e volta à versão no ar (ou ao conteúdo de fábrica). Não volta: confirme com a pessoa antes. Passe a `revisao` lida por último: se o rascunho mudou depois dela, nada é descartado (409).",
        ability: "publicar",
        annotations: DESTRUCTIVE,
        input: z.strictObject({ revisao: z.number().int().min(0).describe("Revisão do rascunho que a pessoa viu e quer descartar.") }),
        async run(input, { deps, actor }) {
            const draft = await discardLandingDraft(deps, actor, { revisao: input.revisao })
            return { revisao: draft.revisao, baseVersao: draft.baseVersao }
        },
    }),
]

/** A capacidade vale para esta credencial? Usar IA exige também editar (a proposta entra no rascunho). */
export function landingAbilityAllowed(abilities: LandingAbilities, ability: LandingAbility): boolean {
    if (ability === "ia") return abilities.ia && abilities.editar
    return abilities[ability]
}

/** Ferramentas liberadas para as capacidades (o que `tools/list` mostra). */
export function landingMcpToolsFor(abilities: LandingAbilities): LandingMcpTool[] {
    return LANDING_MCP_TOOLS.filter((entry) => landingAbilityAllowed(abilities, entry.ability))
}

/** Descritores para `tools/list` (JSON Schema da entrada e anotações). */
export function landingMcpToolList(abilities: LandingAbilities): LandingMcpToolDescriptor[] {
    return landingMcpToolsFor(abilities).map((entry) => ({
        name: entry.name,
        title: entry.title,
        description: entry.description,
        inputSchema: jsonSchema(entry.input, "input"),
        annotations: { title: entry.title, ...entry.annotations },
    }))
}

/**
 * Executa uma ferramenta: confere a capacidade DE NOVO (404 ferramenta desconhecida, 403 sem a capacidade), valida a
 * entrada (400) e chama a mesma função do editor. Erros de regra saem como `DomainError` com a mensagem em pt-BR.
 */
export async function runLandingMcpTool(name: string, input: unknown, ctx: LandingMcpContext): Promise<unknown> {
    const entry = LANDING_MCP_TOOLS.find((item) => item.name === name)
    if (!entry) throw new DomainError(404, `Ferramenta desconhecida: ${name}`, "NOT_FOUND")
    if (!landingAbilityAllowed(ctx.abilities, entry.ability)) throw new DomainError(403, LANDING_ABILITY_MESSAGES[entry.ability], "FORBIDDEN")
    const parsed = entry.input.safeParse(input ?? {})
    if (!parsed.success) throw new DomainError(400, firstIssueMessage(parsed.error), "VALIDATION_ERROR", parsed.error.issues.slice(0, 10))
    return entry.run(parsed.data, { ...ctx, deps: landingEditorDeps() })
}
