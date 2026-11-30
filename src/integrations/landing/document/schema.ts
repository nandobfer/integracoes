import { z, type ZodType } from "zod"
import { LANDING_ID_PATTERN } from "./ids"
import { LANDING_BLOCK_ORIGINS, LANDING_SCHEMA_VERSION, type LandingBlock, type LandingDocument, type LandingKitModel, type LandingSection } from "./definition"
import { landingDocumentProblems } from "./rules"
import { LANDING_COLUMNS, LANDING_FONT_WEIGHTS, LANDING_LAYOUT_MODES, LANDING_LINE_HEIGHTS, LANDING_TEXT_ALIGNS, LANDING_TEXT_SIZES, type LandingResponsive } from "./tokens"

/**
 * Schemas do documento por blocos, montados a partir do kit do app (módulo PURO). Todos ESTRITOS e sem `.default()`:
 * o mesmo schema valida o rascunho, a publicação e a saída dos agentes. A leitura de versões gravadas passa antes pela
 * migração do kit (`storedDocument`), que converte o formato antigo.
 */

const nonEmptyTuple = (values: readonly string[], fallback: string): [string, ...string[]] => (values.length ? (values as [string, ...string[]]) : [fallback])

export function responsiveSchema<S extends ZodType>(value: S) {
    return z.strictObject({ base: value.nullable(), lg: value.nullable() })
}

export interface LandingDocumentSchemas {
    spacing: ZodType<string>
    responsiveSpacing: ZodType<LandingResponsive<string>>
    textStyle: ZodType<LandingBlock["estilo"]>
    columns: ZodType<LandingBlock["colunas"]>
    block: ZodType<LandingBlock>
    section: ZodType<LandingSection>
    /** Documento completo, com as regras da página. */
    document: ZodType<LandingDocument>
    /** Leitura do que está gravado: migra o formato antigo e valida como `document`. */
    storedDocument: ZodType<LandingDocument>
    seo: ZodType<LandingDocument["seo"]>
    /** Schema do conteúdo de um tipo de bloco. */
    content(tipo: string): ZodType | undefined
}

const cache = new WeakMap<LandingKitModel, LandingDocumentSchemas>()

export function landingDocumentSchemas(model: LandingKitModel): LandingDocumentSchemas {
    const cached = cache.get(model)
    if (cached) return cached

    const id = z.string({ error: "Id inválido" }).regex(LANDING_ID_PATTERN, "Id inválido")
    const spacing = z.enum(nonEmptyTuple(model.espacamentos.map((step) => step.token), "0"), { error: "Use um passo da escala de espaçamento" })
    const responsiveSpacing = responsiveSchema(spacing)
    const font = z.enum(nonEmptyTuple(model.fontes.map((item) => item.token), "sans"), { error: "Escolha uma fonte da lista" })
    const color = z.enum(nonEmptyTuple(model.cores.map((item) => item.token), "foreground"), { error: "Escolha uma cor da paleta do tema" })
    const columnValue = z.union(LANDING_COLUMNS.map((n) => z.literal(n)) as unknown as [z.ZodLiteral<1>, z.ZodLiteral<2>, z.ZodLiteral<3>, z.ZodLiteral<4>], { error: "Use de 1 a 4 colunas" })
    const columns = responsiveSchema(columnValue)
    const textStyle = z.strictObject({
        fonte: font.nullable(),
        cor: color.nullable(),
        peso: z.enum(LANDING_FONT_WEIGHTS, { error: "Peso inválido" }).nullable(),
        tamanho: responsiveSchema(z.enum(LANDING_TEXT_SIZES, { error: "Tamanho inválido" })),
        alturaLinha: z.enum(LANDING_LINE_HEIGHTS, { error: "Altura de linha inválida" }).nullable(),
        alinhamento: z.enum(LANDING_TEXT_ALIGNS, { error: "Alinhamento inválido" }).nullable(),
    })
    const blockBase = {
        id,
        origem: z.enum(LANDING_BLOCK_ORIGINS, { error: "Origem inválida" }),
        estilo: textStyle,
        espacamento: z.strictObject({ antes: responsiveSpacing, depois: responsiveSpacing }),
        colunas: columns,
    }
    const blockTypes = Object.values(model.blocos)
    if (!blockTypes.length) throw new Error("O kit da Landing Page precisa de ao menos um tipo de bloco")
    const blockVariants = blockTypes.map((type) => z.strictObject({ ...blockBase, tipo: z.literal(type.tipo), conteudo: type.schema }))
    const block = z.discriminatedUnion("tipo", blockVariants as unknown as [z.ZodObject, ...z.ZodObject[]], { error: "Tipo de bloco desconhecido" }) as unknown as ZodType<LandingBlock>

    const section = z.strictObject({
        id,
        tipo: z.enum(nonEmptyTuple(Object.keys(model.secoes), "livre"), { error: "Tipo de seção desconhecido" }),
        visivel: z.boolean({ error: "Informe se a seção aparece" }),
        rotuloMenu: z.string({ error: "Nome no menu inválido" }).trim().min(1, "Informe o nome no menu").max(model.limites.rotuloMenu, `Use no máximo ${model.limites.rotuloMenu} caracteres`).nullable(),
        layout: z.strictObject({ modo: z.enum(LANDING_LAYOUT_MODES, { error: "Arranjo inválido" }), colunas: columns }),
        espacamento: z.strictObject({ topo: responsiveSpacing, base: responsiveSpacing, gap: responsiveSpacing }),
        blocos: z.array(block),
    }) as unknown as ZodType<LandingSection>

    const seo = z.strictObject({
        titulo: z.string({ error: "Informe o título nos buscadores" }).trim().min(1, "Informe o título nos buscadores").max(model.limites.seoTitulo, `Use no máximo ${model.limites.seoTitulo} caracteres`),
        descricao: z
            .string({ error: "Informe a descrição nos buscadores" })
            .trim()
            .min(1, "Informe a descrição nos buscadores")
            .max(model.limites.seoDescricao, `Use no máximo ${model.limites.seoDescricao} caracteres`),
    })

    const document = z
        .strictObject({ schemaVersion: z.literal(LANDING_SCHEMA_VERSION, { error: "Versão do documento inválida" }), seo, secoes: z.array(section).min(1, "A página precisa de ao menos uma seção") })
        .superRefine((value, context) => {
            for (const problem of landingDocumentProblems(model, value as LandingDocument)) context.addIssue({ code: "custom", path: problem.path, message: problem.message })
        }) as unknown as ZodType<LandingDocument>

    const storedDocument = z.preprocess((value) => {
        if (value && typeof value === "object" && (value as { schemaVersion?: unknown }).schemaVersion === LANDING_SCHEMA_VERSION) return value
        return model.migrar?.(value) ?? value
    }, document) as unknown as ZodType<LandingDocument>

    const schemas: LandingDocumentSchemas = {
        spacing,
        responsiveSpacing,
        textStyle: textStyle as unknown as ZodType<LandingBlock["estilo"]>,
        columns: columns as unknown as ZodType<LandingBlock["colunas"]>,
        block,
        section,
        document,
        storedDocument,
        seo,
        content: (tipo) => model.blocos[tipo]?.schema,
    }
    cache.set(model, schemas)
    return schemas
}

/** Primeira mensagem de um erro de validação, com o caminho legível (para respostas 422 e avisos). */
export function firstIssueMessage(error: z.ZodError): string {
    const issue = error.issues[0]
    return issue?.message ?? "Conteúdo inválido"
}
