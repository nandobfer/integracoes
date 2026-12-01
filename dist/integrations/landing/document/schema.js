import { z } from "zod";
import { LANDING_ID_PATTERN } from "./ids.js";
import { LANDING_BLOCK_ORIGINS, LANDING_MOTION_NONE, LANDING_SCHEMA_VERSION, LANDING_SECTION_SEQUENCES, LANDING_SECTION_TRIGGERS } from "./definition.js";
import { landingDocumentProblems } from "./rules.js";
import { LANDING_COLUMNS, LANDING_FONT_WEIGHTS, LANDING_LAYOUT_MODES, LANDING_LINE_HEIGHTS, LANDING_TEXT_ALIGNS, LANDING_TEXT_SIZES } from "./tokens.js";
/**
 * Schemas do documento por blocos, montados a partir do kit do app (módulo PURO). Todos ESTRITOS e sem `.default()`:
 * o mesmo schema valida o rascunho, a publicação e a saída dos agentes. A leitura de versões gravadas passa antes pela
 * migração do kit (`storedDocument`), que converte o formato antigo.
 */
const nonEmptyTuple = (values, fallback) => (values.length ? values : [fallback]);
export function responsiveSchema(value) {
    return z.strictObject({ base: value.nullable(), lg: value.nullable() });
}
const isV2 = (value) => Boolean(value && typeof value === "object" && value.schemaVersion === LANDING_SCHEMA_VERSION);
/**
 * Completa um documento v2 gravado num formato anterior do kit: o `normalizar` de cada bloco e depois o do kit. Nunca
 * lança (o que não dá para completar fica como está e o schema recusa); devolve uma cópia.
 */
export function normalizeLandingDocument(model, value) {
    if (!isV2(value))
        return value;
    let doc = structuredClone(value);
    if (Array.isArray(doc.secoes)) {
        for (const section of doc.secoes) {
            if (!section || typeof section !== "object" || !Array.isArray(section.blocos))
                continue;
            for (const block of section.blocos) {
                const type = block && typeof block === "object" ? model.blocos[block.tipo] : undefined;
                if (!type?.normalizar || !block.conteudo || typeof block.conteudo !== "object")
                    continue;
                try {
                    block.conteudo = type.normalizar(block.conteudo);
                }
                catch {
                    // O schema recusa o que não deu para completar.
                }
            }
        }
    }
    if (model.normalizar) {
        try {
            doc = model.normalizar(doc);
        }
        catch {
            // Idem.
        }
    }
    return doc;
}
const cache = new WeakMap();
export function landingDocumentSchemas(model) {
    const cached = cache.get(model);
    if (cached)
        return cached;
    const id = z.string({ error: "Id inválido" }).regex(LANDING_ID_PATTERN, "Id inválido");
    const spacing = z.enum(nonEmptyTuple(model.espacamentos.map((step) => step.token), "0"), { error: "Use um passo da escala de espaçamento" });
    const responsiveSpacing = responsiveSchema(spacing);
    const font = z.enum(nonEmptyTuple(model.fontes.map((item) => item.token), "sans"), { error: "Escolha uma fonte da lista" });
    const color = z.enum(nonEmptyTuple(model.cores.map((item) => item.token), "foreground"), { error: "Escolha uma cor da paleta do tema" });
    const columnValue = z.union(LANDING_COLUMNS.map((n) => z.literal(n)), { error: "Use de 1 a 4 colunas" });
    const columns = responsiveSchema(columnValue);
    const textStyle = z.strictObject({
        fonte: font.nullable(),
        cor: color.nullable(),
        peso: z.enum(LANDING_FONT_WEIGHTS, { error: "Peso inválido" }).nullable(),
        tamanho: responsiveSchema(z.enum(LANDING_TEXT_SIZES, { error: "Tamanho inválido" })),
        alturaLinha: z.enum(LANDING_LINE_HEIGHTS, { error: "Altura de linha inválida" }).nullable(),
        alinhamento: z.enum(LANDING_TEXT_ALIGNS, { error: "Alinhamento inválido" }).nullable(),
    });
    const catalog = model.movimentos;
    const tokens = (values, extra = []) => z.enum(nonEmptyTuple([...extra, ...values.map((value) => value.token)], LANDING_MOTION_NONE), { error: "Use um valor do catálogo de movimento" }).nullable();
    const motion = catalog
        ? {
            page: z.strictObject({ ativo: z.boolean({ error: "Informe se as animações estão ligadas" }).nullable(), rolagemSuave: z.boolean({ error: "Informe a rolagem suave" }).nullable() }),
            section: z.strictObject({
                gatilho: z.enum(LANDING_SECTION_TRIGGERS, { error: "Gatilho inválido" }).nullable(),
                sequencia: z.enum(LANDING_SECTION_SEQUENCES, { error: "Sequência inválida" }).nullable(),
                intervalo: tokens(catalog.intervalos),
                detalhes: z.boolean({ error: "Informe os detalhes" }).nullable(),
            }),
            block: z.strictObject({
                entrada: tokens(catalog.entradas, [LANDING_MOTION_NONE]),
                duracao: tokens(catalog.duracoes),
                atraso: tokens(catalog.atrasos),
                detalhes: z.boolean({ error: "Informe os detalhes" }).nullable(),
                interacao: tokens(catalog.interacoes, [LANDING_MOTION_NONE]),
                laco: tokens(catalog.lacos, [LANDING_MOTION_NONE]),
            }),
        }
        : null;
    const blockBase = {
        id,
        origem: z.enum(LANDING_BLOCK_ORIGINS, { error: "Origem inválida" }),
        estilo: textStyle,
        espacamento: z.strictObject({ antes: responsiveSpacing, depois: responsiveSpacing }),
        colunas: columns,
        ...(motion ? { movimento: motion.block.optional() } : {}),
    };
    const blockTypes = Object.values(model.blocos);
    if (!blockTypes.length)
        throw new Error("O kit da Landing Page precisa de ao menos um tipo de bloco");
    const blockVariants = blockTypes.map((type) => z.strictObject({ ...blockBase, tipo: z.literal(type.tipo), conteudo: type.schema }));
    const block = z.discriminatedUnion("tipo", blockVariants, { error: "Tipo de bloco desconhecido" });
    const section = z.strictObject({
        id,
        tipo: z.enum(nonEmptyTuple(Object.keys(model.secoes), "livre"), { error: "Tipo de seção desconhecido" }),
        visivel: z.boolean({ error: "Informe se a seção aparece" }),
        rotuloMenu: z.string({ error: "Nome no menu inválido" }).trim().min(1, "Informe o nome no menu").max(model.limites.rotuloMenu, `Use no máximo ${model.limites.rotuloMenu} caracteres`).nullable(),
        layout: z.strictObject({ modo: z.enum(LANDING_LAYOUT_MODES, { error: "Arranjo inválido" }), colunas: columns }),
        espacamento: z.strictObject({ topo: responsiveSpacing, base: responsiveSpacing, gap: responsiveSpacing }),
        blocos: z.array(block),
        ...(motion ? { movimento: motion.section.optional() } : {}),
    });
    const seo = z.strictObject({
        titulo: z.string({ error: "Informe o título nos buscadores" }).trim().min(1, "Informe o título nos buscadores").max(model.limites.seoTitulo, `Use no máximo ${model.limites.seoTitulo} caracteres`),
        descricao: z
            .string({ error: "Informe a descrição nos buscadores" })
            .trim()
            .min(1, "Informe a descrição nos buscadores")
            .max(model.limites.seoDescricao, `Use no máximo ${model.limites.seoDescricao} caracteres`),
    });
    const document = z
        .strictObject({ schemaVersion: z.literal(LANDING_SCHEMA_VERSION, { error: "Versão do documento inválida" }), seo, secoes: z.array(section).min(1, "A página precisa de ao menos uma seção"), ...(motion ? { movimento: motion.page.optional() } : {}) })
        .superRefine((value, context) => {
        for (const problem of landingDocumentProblems(model, value))
            context.addIssue({ code: "custom", path: problem.path, message: problem.message });
    });
    const storedDocument = z.preprocess((value) => normalizeLandingDocument(model, isV2(value) ? value : (model.migrar?.(value) ?? value)), document);
    const schemas = {
        spacing,
        responsiveSpacing,
        textStyle: textStyle,
        columns: columns,
        block,
        section,
        document,
        storedDocument,
        seo,
        content: (tipo) => model.blocos[tipo]?.schema,
        motion: motion,
    };
    cache.set(model, schemas);
    return schemas;
}
/** Primeira mensagem de um erro de validação, com o caminho legível (para respostas 422 e avisos). */
export function firstIssueMessage(error) {
    const issue = error.issues[0];
    return issue?.message ?? "Conteúdo inválido";
}
