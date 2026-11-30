import { z } from "zod";
import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Guias" (subpath `/guias`, id `guides`) — parte PURA: a definição (com o tamanho da janela do guia), os
 * limites e as mensagens, os schemas (montados a partir do catálogo de telas e elementos do app: os MESMOS na API, no
 * editor e nas ferramentas), os DTOs e as funções do conteúdo. Um guia por tela; o rascunho fica no guia e cada
 * publicação gera uma versão imutável que vira a ativa. O catálogo, o armazenamento e a exibição na tela são do app.
 */
export declare const GUIAS_INTEGRATION_ID = "guides";
export declare const GUIDE_LIMITS: {
    readonly tituloGuia: 80;
    readonly passos: 15;
    readonly tituloPasso: 60;
    readonly textoPasso: 280;
    readonly alvos: 5;
    readonly acoes: 3;
    readonly rotuloAcao: 40;
    readonly complemento: 120;
    readonly notas: 500;
    readonly legenda: 140;
};
export declare const GUIDE_AUDIT_ENTITY = "GuiaPrimeirosPassos";
/** Evento no canal da integração (`private-integration-guides`): `{ guideId }`. */
export declare const GUIDES_UPDATED_EVENT = "guides-updated";
export declare const GUIDE_MESSAGES: {
    readonly unchanged: "O conteúdo é igual ao da versão vigente.";
    readonly conflict: "Outra pessoa alterou este guia ao mesmo tempo. Recarregue e revise.";
    readonly routeTaken: "Esta tela já tem um guia. Edite o guia existente.";
    readonly notPublished: "Publique uma versão antes de ativar o guia.";
    readonly notFound: "Guia não encontrado.";
    readonly versionNotFound: "Versão não encontrada.";
    readonly archived: "Este guia está arquivado. Desarquive para alterar.";
    readonly invalidRoute: "Escolha uma tela da lista.";
};
/** Tamanho do painel do guia (px): campos `janelaLargura` e `janelaAltura` da integração. */
export declare const GUIDE_WINDOW: {
    readonly largura: {
        readonly padrao: 440;
        readonly min: 320;
        readonly max: 720;
    };
    readonly altura: {
        readonly padrao: 560;
        readonly min: 320;
        readonly max: 900;
    };
};
export type GuideSituation = "ativos" | "inativos" | "arquivados" | "todos";
export type GuideScope = "empresa" | "global";
/** Catálogo PURO do app (telas que aceitam guia e elementos destacáveis), usado nos schemas. */
export interface GuideCatalogRules {
    /** Padrão de tela do catálogo (ex.: `/{empresa}/dashboard`). */
    isRoutePattern(value: string): boolean;
    /** Destino de um botão: tela do catálogo sem item específico. */
    isDestination(value: string): boolean;
    /** O elemento existe no catálogo. */
    targetExists(id: string): boolean;
}
/** Schemas dos guias a partir do catálogo do app (mesmos limites e mensagens). */
export declare function guideSchemasFor(catalog: GuideCatalogRules): {
    guideRouteField: z.ZodString;
    guideActionSchema: z.ZodObject<{
        rotulo: z.ZodString;
        destino: z.ZodString;
        complemento: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>;
    guideStepSchema: z.ZodObject<{
        id: z.ZodString;
        titulo: z.ZodString;
        texto: z.ZodString;
        alvos: z.ZodDefault<z.ZodArray<z.ZodString>>;
        pularSemAlvo: z.ZodDefault<z.ZodBoolean>;
        acoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
            rotulo: z.ZodString;
            destino: z.ZodString;
            complemento: z.ZodDefault<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    guideContentSchema: z.ZodObject<{
        titulo: z.ZodString;
        passos: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            titulo: z.ZodString;
            texto: z.ZodString;
            alvos: z.ZodDefault<z.ZodArray<z.ZodString>>;
            pularSemAlvo: z.ZodDefault<z.ZodBoolean>;
            acoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
                rotulo: z.ZodString;
                destino: z.ZodString;
                complemento: z.ZodDefault<z.ZodString>;
            }, z.core.$strip>>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    guideCreateSchema: z.ZodObject<{
        rota: z.ZodString;
        titulo: z.ZodString;
    }, z.core.$strict>;
    guideDraftSchema: z.ZodObject<{
        rev: z.ZodNumber;
        conteudo: z.ZodObject<{
            titulo: z.ZodString;
            passos: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                titulo: z.ZodString;
                texto: z.ZodString;
                alvos: z.ZodDefault<z.ZodArray<z.ZodString>>;
                pularSemAlvo: z.ZodDefault<z.ZodBoolean>;
                acoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    rotulo: z.ZodString;
                    destino: z.ZodString;
                    complemento: z.ZodDefault<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strict>;
    guidePublishSchema: z.ZodObject<{
        rev: z.ZodNumber;
        notas: z.ZodDefault<z.ZodString>;
        reexibir: z.ZodDefault<z.ZodBoolean>;
        conteudo: z.ZodOptional<z.ZodObject<{
            titulo: z.ZodString;
            passos: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                titulo: z.ZodString;
                texto: z.ZodString;
                alvos: z.ZodDefault<z.ZodArray<z.ZodString>>;
                pularSemAlvo: z.ZodDefault<z.ZodBoolean>;
                acoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    rotulo: z.ZodString;
                    destino: z.ZodString;
                    complemento: z.ZodDefault<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strict>;
};
export type GuideSchemas = ReturnType<typeof guideSchemasFor>;
export type GuideContent = z.output<GuideSchemas["guideContentSchema"]>;
export type GuideStep = z.output<GuideSchemas["guideStepSchema"]>;
export type GuideAction = z.output<GuideSchemas["guideActionSchema"]>;
export type GuideContentInput = z.input<GuideSchemas["guideContentSchema"]>;
export declare const guideActivateVersionSchema: z.ZodObject<{
    rev: z.ZodNumber;
}, z.core.$strict>;
export declare const guideStatusSchema: z.ZodObject<{
    rev: z.ZodNumber;
    ativo: z.ZodOptional<z.ZodBoolean>;
    arquivado: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const guideListQuerySchema: z.ZodObject<{
    situacao: z.ZodDefault<z.ZodEnum<{
        ativos: "ativos";
        inativos: "inativos";
        arquivados: "arquivados";
        todos: "todos";
    }>>;
}, z.core.$strip>;
/** Exibição na tela da pessoa. */
export declare const guideCurrentQuerySchema: z.ZodObject<{
    caminho: z.ZodString;
    slug: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const guideOpenedSchema: z.ZodObject<{
    versao: z.ZodNumber;
    slug: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const guideMissingTargetsSchema: z.ZodObject<{
    versao: z.ZodNumber;
    alvos: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export interface GuideSummaryDto {
    id: string;
    rota: string;
    rotaTitulo: string;
    titulo: string;
    ativo: boolean;
    arquivado: boolean;
    versaoAtiva: number | null;
    publicadoEm: string | null;
    publicadoPorNome: string | null;
    temRascunho: boolean;
    /** Elementos não encontrados na última verificação (aviso do editor). */
    alvosAusentes: number;
    rev: number;
}
export interface GuideVersionSummaryDto {
    versao: number;
    publicadoEm: string;
    publicadoPor: string;
    publicadoPorNome: string | null;
    notas: string;
    reexibir: boolean;
}
export interface GuideVersionDto extends GuideVersionSummaryDto {
    conteudo: GuideContent;
}
export interface GuideMissingTargetDto {
    alvo: string;
    caminho: string;
    versao: number;
    ultimaVez: string;
    vezes: number;
    /** Títulos dos passos da versão ativa que usam o elemento. */
    passos: string[];
}
export interface GuideDetailDto {
    id: string;
    rota: string;
    rotaTitulo: string;
    escopo: GuideScope;
    ativo: boolean;
    arquivado: boolean;
    versaoAtiva: number | null;
    rev: number;
    /** Rascunho salvo; `null` = igual à vigente (ou, sem publicação, o conteúdo inicial). */
    rascunho: GuideContent | null;
    rascunhoEm: string | null;
    vigente: GuideVersionDto | null;
    historico: GuideVersionSummaryDto[];
    alvosAusentes: GuideMissingTargetDto[];
}
/** Guia como a pessoa vê na tela: só a versão ativa. */
export interface GuideRuntimeDto {
    id: string;
    rota: string;
    versao: number;
    conteudo: GuideContent;
}
export interface GuideCurrentDto {
    guia: GuideRuntimeDto | null;
    /** Exibição automática: primeira visita, ou versão publicada com "Mostrar de novo" posterior à vista. */
    exibirAgora: boolean;
}
export interface GuideRouteOptionDto {
    padrao: string;
    titulo: string;
    escopo: GuideScope;
    /** Guia existente (não arquivado) da tela. */
    guiaId: string | null;
}
export interface GuideTargetOptionDto {
    id: string;
    caminho: string;
    rota: string;
    abridor: string | null;
}
/** Passo novo do editor. */
export declare function newGuideStep(id: string): GuideStep;
export declare function newGuideAction(): GuideAction;
/** Chave estável de um conteúdo (chaves ordenadas): compara o formulário com o que veio do servidor. */
export declare function guideContentKey(value: unknown): string;
/** Mesmo conteúdo depois do schema (texto com trim e chaves em ordem estável). */
export declare function sameGuideContentBy(schema: GuideSchemas["guideContentSchema"], a: unknown, b: unknown): boolean;
/** Rótulo de uma tela no seletor: "Dashboard (/{empresa}/dashboard)". */
export declare function guideRouteOptionLabel(route: Pick<GuideRouteOptionDto, "padrao" | "titulo">): string;
export declare function guiasIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
