import { z } from "zod";
import { defineLibraryIntegration } from "../../core/definition.js";
/**
 * Integração "Guias" (subpath `/guias`, id `guides`) — parte PURA: a definição (com o tamanho da janela do guia), os
 * limites e as mensagens, os schemas (montados a partir do catálogo de telas e elementos do app: os MESMOS na API, no
 * editor e nas ferramentas), os DTOs e as funções do conteúdo. Um guia por tela; o rascunho fica no guia e cada
 * publicação gera uma versão imutável que vira a ativa. O catálogo, o armazenamento e a exibição na tela são do app.
 */
export const GUIAS_INTEGRATION_ID = "guides";
export const GUIDE_LIMITS = {
    tituloGuia: 80,
    passos: 15,
    tituloPasso: 60,
    textoPasso: 280,
    alvos: 5,
    acoes: 3,
    rotuloAcao: 40,
    complemento: 120,
    notas: 500,
    legenda: 140,
};
export const GUIDE_AUDIT_ENTITY = "GuiaPrimeirosPassos";
/** Evento no canal da integração (`private-integration-guides`): `{ guideId }`. */
export const GUIDES_UPDATED_EVENT = "guides-updated";
export const GUIDE_MESSAGES = {
    unchanged: "O conteúdo é igual ao da versão vigente.",
    conflict: "Outra pessoa alterou este guia ao mesmo tempo. Recarregue e revise.",
    routeTaken: "Esta tela já tem um guia. Edite o guia existente.",
    notPublished: "Publique uma versão antes de ativar o guia.",
    notFound: "Guia não encontrado.",
    versionNotFound: "Versão não encontrada.",
    archived: "Este guia está arquivado. Desarquive para alterar.",
    invalidRoute: "Escolha uma tela da lista.",
};
/** Tamanho do painel do guia (px): campos `janelaLargura` e `janelaAltura` da integração. */
export const GUIDE_WINDOW = {
    largura: { padrao: 440, min: 320, max: 720 },
    altura: { padrao: 560, min: 320, max: 900 },
};
const revField = z.number().int().min(0).describe("Revisão lida do guia (`rev`): a corrida recebe 409");
/** Schemas dos guias a partir do catálogo do app (mesmos limites e mensagens). */
export function guideSchemasFor(catalog) {
    const guideRouteField = z
        .string()
        .trim()
        .refine((value) => catalog.isRoutePattern(value), "Escolha uma tela da lista")
        .describe("Padrão da tela no catálogo de rotas (ex.: /{empresa}/dashboard)");
    const guideActionSchema = z.object({
        rotulo: z.string().trim().min(1, "Informe o rótulo do botão").max(GUIDE_LIMITS.rotuloAcao, `Até ${GUIDE_LIMITS.rotuloAcao} caracteres`),
        destino: z
            .string()
            .trim()
            .refine((value) => catalog.isDestination(value), "Escolha uma tela da lista (sem item específico)")
            .describe("Padrão da tela de destino (sem {id})"),
        complemento: z
            .string()
            .trim()
            .max(GUIDE_LIMITS.complemento, `Até ${GUIDE_LIMITS.complemento} caracteres`)
            .refine((value) => value === "" || /^\?[\w\-.~%=&]+$/.test(value), "Use o formato ?visao=equipe")
            .default("")
            .describe("Parâmetros da tela de destino, ex.: ?visao=equipe"),
    });
    const guideStepSchema = z.object({
        id: z.string().trim().min(1).max(40),
        titulo: z.string().trim().min(1, "Informe o título do passo").max(GUIDE_LIMITS.tituloPasso, `Até ${GUIDE_LIMITS.tituloPasso} caracteres`),
        texto: z.string().trim().min(1, "Escreva o texto do passo").max(GUIDE_LIMITS.textoPasso, `Até ${GUIDE_LIMITS.textoPasso} caracteres`),
        alvos: z
            .array(z.string().trim().refine((id) => catalog.targetExists(id), "Elemento desconhecido"))
            .max(GUIDE_LIMITS.alvos, `No máximo ${GUIDE_LIMITS.alvos} elementos por passo`)
            .refine((ids) => new Set(ids).size === ids.length, "Elemento repetido no passo")
            .default([])
            .describe("Ids dos elementos destacados, na ordem do realce (catálogo de elementos da tela)"),
        pularSemAlvo: z.boolean().default(false).describe("Pula o passo quando nenhum elemento dele está na tela da pessoa"),
        acoes: z.array(guideActionSchema).max(GUIDE_LIMITS.acoes, `No máximo ${GUIDE_LIMITS.acoes} botões por passo`).default([]),
    });
    const guideContentSchema = z.object({
        titulo: z.string().trim().min(1, "Informe o título do guia").max(GUIDE_LIMITS.tituloGuia, `Até ${GUIDE_LIMITS.tituloGuia} caracteres`),
        passos: z.array(guideStepSchema).min(1, "O guia precisa de ao menos um passo").max(GUIDE_LIMITS.passos, `No máximo ${GUIDE_LIMITS.passos} passos`),
    });
    const guideCreateSchema = z.strictObject({
        rota: guideRouteField,
        titulo: z.string().trim().min(1, "Informe o título do guia").max(GUIDE_LIMITS.tituloGuia, `Até ${GUIDE_LIMITS.tituloGuia} caracteres`),
    });
    const guideDraftSchema = z.strictObject({ rev: revField, conteudo: guideContentSchema });
    const guidePublishSchema = z.strictObject({
        rev: revField,
        notas: z.string().trim().max(GUIDE_LIMITS.notas, `Até ${GUIDE_LIMITS.notas} caracteres`).default(""),
        reexibir: z.boolean().default(false).describe("Mostrar de novo, uma vez, para quem já viu o guia"),
        conteudo: guideContentSchema.optional().describe("Conteúdo a publicar; sem ele, publica o rascunho salvo"),
    });
    return { guideRouteField, guideActionSchema, guideStepSchema, guideContentSchema, guideCreateSchema, guideDraftSchema, guidePublishSchema };
}
export const guideActivateVersionSchema = z.strictObject({ rev: revField });
export const guideStatusSchema = z
    .strictObject({ rev: revField, ativo: z.boolean().optional(), arquivado: z.boolean().optional() })
    .refine((value) => value.ativo !== undefined || value.arquivado !== undefined, "Nada para alterar");
export const guideListQuerySchema = z.object({ situacao: z.enum(["ativos", "inativos", "arquivados", "todos"]).default("todos") });
/** Exibição na tela da pessoa. */
export const guideCurrentQuerySchema = z.object({ caminho: z.string().trim().min(1).max(300), slug: z.string().trim().max(80).optional() });
export const guideOpenedSchema = z.strictObject({ versao: z.number().int().min(1), slug: z.string().trim().max(80).nullable().optional() });
export const guideMissingTargetsSchema = z.strictObject({ versao: z.number().int().min(1), alvos: z.array(z.string().trim().min(1).max(120)).min(1).max(GUIDE_LIMITS.alvos * GUIDE_LIMITS.passos) });
// ---- Conteúdo ----
/** Passo novo do editor. */
export function newGuideStep(id) {
    return { id, titulo: "", texto: "", alvos: [], pularSemAlvo: false, acoes: [] };
}
export function newGuideAction() {
    return { rotulo: "", destino: "", complemento: "" };
}
/** Chave estável de um conteúdo (chaves ordenadas): compara o formulário com o que veio do servidor. */
export function guideContentKey(value) {
    const sort = (item) => Array.isArray(item) ? item.map(sort) : item && typeof item === "object" ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, sort(item[key])])) : item;
    return JSON.stringify(sort(value ?? null));
}
/** Mesmo conteúdo depois do schema (texto com trim e chaves em ordem estável). */
export function sameGuideContentBy(schema, a, b) {
    if (a == null || b == null)
        return false;
    const left = schema.safeParse(a);
    const right = schema.safeParse(b);
    return left.success && right.success && JSON.stringify(left.data) === JSON.stringify(right.data);
}
/** Rótulo de uma tela no seletor: "Dashboard (/{empresa}/dashboard)". */
export function guideRouteOptionLabel(route) {
    return `${route.titulo} (${route.padrao})`;
}
export function guiasIntegration(overrides = {}) {
    return defineLibraryIntegration({
        id: GUIAS_INTEGRATION_ID,
        name: "Guias",
        description: "Guias de primeiros passos de cada tela, com realce dos elementos e versões",
        streamsDebugOverPusher: true,
        publicFields: [
            {
                key: "janelaLargura",
                label: "Largura da janela do guia",
                description: "Largura do painel do guia no computador. No celular, o painel ocupa a largura da tela",
                kind: "number",
                unit: "px",
                defaultValue: GUIDE_WINDOW.largura.padrao,
                min: GUIDE_WINDOW.largura.min,
                max: GUIDE_WINDOW.largura.max,
                required: true,
            },
            {
                key: "janelaAltura",
                label: "Altura da janela do guia",
                description: "Altura máxima do painel do guia no computador e altura da conversa aberta pelo campo do guia",
                kind: "number",
                unit: "px",
                defaultValue: GUIDE_WINDOW.altura.padrao,
                min: GUIDE_WINDOW.altura.min,
                max: GUIDE_WINDOW.altura.max,
                required: true,
            },
        ],
        secretFields: [],
        ...overrides,
    });
}
