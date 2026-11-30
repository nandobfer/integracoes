import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import type { IntegrationTester } from "../../server/tester";
import { type ModuleFallbackLogger } from "../shared/module-log";
import { type GuideContent, type GuideCurrentDto, type GuideDetailDto, type GuideRouteOptionDto, type GuideRuntimeDto, type GuideSchemas, type GuideScope, type GuideSituation, type GuideSummaryDto, type GuideTargetOptionDto, type GuideVersionDto } from "./index";
/**
 * Servidor dos Guias: administração (lista, detalhe, criar, rascunho, publicar, tornar ativa, ativar/arquivar), com a
 * `rev` lida em toda mutação (corrida = 409 `VERSION_CONFLICT`), auditoria e aviso em tempo real só depois de gravar;
 * e a exibição na tela da pessoa (guia da tela, "já viu", elementos não encontrados). O app injeta o armazenamento, o
 * catálogo de telas e elementos, os guias de fábrica e o que fazer quando um guia é aberto de fato.
 */
export interface StoredGuideMissingTarget {
    alvo: string;
    versao: number;
    ultimaVez: Date | string;
    vezes: number;
}
export interface StoredGuide {
    id: string;
    rota: string;
    ativo: boolean;
    arquivado: boolean;
    versaoAtiva: number | null;
    ultimaVersao: number;
    rev: number;
    rascunho: unknown;
    rascunhoPor: string | null;
    rascunhoEm: Date | string | null;
    alvosAusentes: StoredGuideMissingTarget[];
}
export interface StoredGuideVersion {
    guideId: string;
    versao: number;
    conteudo: unknown;
    notas?: string | null;
    reexibir?: boolean | null;
    publicadoPor: string;
    publicadoEm: Date | string;
}
/** Campos do guia que as mutações trocam (sempre com a `rev` incrementada pelo armazenamento). */
export type GuideUpdate = Partial<Pick<StoredGuide, "ativo" | "arquivado" | "versaoAtiva" | "ultimaVersao" | "rascunho" | "rascunhoPor" | "rascunhoEm" | "alvosAusentes">>;
export interface GuidesStore {
    /** Guias pela situação, por rota (até 500). */
    list(situacao: GuideSituation): Promise<StoredGuide[]>;
    /** Guia pelo id (`null` também para id inválido). */
    find(id: string): Promise<StoredGuide | null>;
    /** Guia ativo (não arquivado) da rota. */
    findActiveByRoute(rota: string): Promise<StoredGuide | null>;
    /** Rotas com guia não arquivado. */
    routesInUse(): Promise<{
        rota: string;
        id: string;
    }[]>;
    /** Cria o guia; `null` quando a rota já tem guia (índice único). */
    create(record: {
        rota: string;
        rascunho: GuideContent;
        rascunhoPor: string;
        criadoPor: string;
    }): Promise<StoredGuide | null>;
    /**
     * Troca os campos se a `rev` gravada ainda é `rev`, incrementando-a. `null` = outra mutação ganhou (409).
     * `"duplicate"` = a rota ficou ocupada (desarquivar).
     */
    update(id: string, rev: number, set: GuideUpdate): Promise<StoredGuide | null | "duplicate">;
    /** Versões do guia, da mais nova para a mais antiga (até `limit`). */
    versions(guideId: string, limit: number): Promise<StoredGuideVersion[]>;
    /** Versões pelos pares guia+versão (as vigentes da lista). */
    versionsByPairs(pairs: {
        guideId: string;
        versao: number;
    }[]): Promise<StoredGuideVersion[]>;
    findVersion(guideId: string, versao: number): Promise<StoredGuideVersion | null>;
    /** Cria a versão; `false` quando ela já existe. */
    createVersion(record: StoredGuideVersion): Promise<boolean>;
    /** "Já viu": a maior versão vista pela pessoa. */
    findView(userId: string, guideId: string): Promise<{
        versaoVista: number;
    } | null>;
    markViewed(userId: string, guideId: string, versao: number, at: Date): Promise<void>;
    /** Soma uma ocorrência do elemento não encontrado (entrada nova se não existir; guarda as `max` últimas). */
    recordMissingTarget(guideId: string, alvo: string, versao: number, at: Date, max: number): Promise<void>;
    /** Nomes de quem publicou, pelo id. */
    publisherNames?(ids: string[]): Promise<Map<string, string>>;
}
export interface GuideServerCatalog {
    routes(): readonly {
        padrao: string;
        titulo: string;
        escopo: GuideScope;
    }[];
    isRoutePattern(rota: string): boolean;
    /** Título da tela (padrão: a própria rota). */
    routeTitle(rota: string): string;
    routeScope(rota: string): GuideScope;
    /** Padrão da tela pelo caminho real (`null` fora do catálogo). */
    matchRoute(caminho: string): string | null;
    /** Rotas em que o guia vale, da mais específica (aba) para a reserva (tela). */
    routeChain(padrao: string): readonly string[];
    /** Elementos de uma tela. */
    targetsForRoute(rota: string): readonly GuideTargetOptionDto[];
    /** Caminho legível do elemento (`undefined` fora do catálogo). */
    targetPath(id: string): string | undefined;
    /** O elemento está na tela da rota. */
    targetAppliesTo(id: string, rota: string): boolean;
}
export interface GuiasServerOptions<O = unknown> {
    store: GuidesStore;
    catalog: GuideServerCatalog;
    schemas: GuideSchemas;
    /** Guias de fábrica (idempotente). Devolve o aviso da última falha, mostrado na lista e no teste. Nunca lança. */
    ensureFactory?(): Promise<string | null>;
    /** Guia aberto de fato na tela (ex.: abrir a conversa do guia no assistente). */
    onOpened?(context: {
        guide: GuideRuntimeDto;
        userId: string;
        companyId: string | null;
    }): Promise<O>;
    auditEntity?: string;
    logger?: ModuleFallbackLogger;
}
/** Registra as opções do módulo (o adaptador `guiasServer` também registra). A exibição na tela não precisa da central. */
export declare function configureGuiasServer<O>(options: GuiasServerOptions<O>): void;
export declare const guideLog: () => ModuleFallbackLogger;
/** Conteúdo gravado passa pelo schema; inválido (schema mudou, elemento saiu do catálogo) vira `null`, com aviso no log. */
export declare function normalizeGuideContent(raw: unknown, context: Record<string, unknown>): GuideContent | null;
/** Resumo do conteúdo para a auditoria (nunca o JSON inteiro). */
export declare function guideContentDigest(content: GuideContent | null): Record<string, unknown>;
/** Elementos e destinos do conteúdo valem para a rota do guia (o schema já garante que existem no catálogo). */
export declare function assertContentFitsRoute(rota: string, content: GuideContent): void;
export declare function listGuides(situacao?: GuideSituation): Promise<GuideSummaryDto[]>;
export declare function getGuideDetail(id: string): Promise<GuideDetailDto>;
export declare function getGuideVersion(id: string, versao: number): Promise<GuideVersionDto | null>;
export declare function listGuideRoutes(): Promise<GuideRouteOptionDto[]>;
export declare function listGuideTargets(rota: string): GuideTargetOptionDto[];
export declare function initialGuideContent(titulo: string, stepId?: string): GuideContent;
/** Cria o guia da rota (inativo, com rascunho inicial). Rota que já tem guia (não arquivado) → 409. */
export declare function createGuide(input: {
    rota: string;
    titulo: string;
}, actorId: string): Promise<{
    id: string;
    rev: number;
}>;
/** Salva o rascunho (nunca mexe na vigente). Igual à vigente → rascunho volta a `null`. */
export declare function saveGuideDraft(id: string, input: {
    rev: number;
    conteudo: GuideContent;
}, actorId: string): Promise<{
    rev: number;
}>;
/** Desfazer: o rascunho volta para a vigente (o histórico não muda). */
export declare function discardGuideDraft(id: string, rev: number, actorId: string): Promise<{
    rev: number;
}>;
/**
 * Publica o rascunho (ou o conteúdo enviado) como versão nova, que passa a ser a ativa. A primeira publicação ativa o
 * guia. 400 sem mudança; 409 em corrida (rev ou versão já existente). Nunca altera uma versão já publicada.
 */
export declare function publishGuide(id: string, input: {
    rev: number;
    notas: string;
    reexibir: boolean;
    conteudo?: GuideContent;
}, actorId: string): Promise<{
    versao: number;
    rev: number;
}>;
/** Tornar ativa: reativa uma versão do histórico (sem criar outra). Não reexibe o guia para quem já viu. */
export declare function activateGuideVersion(id: string, versao: number, rev: number, actorId: string): Promise<{
    versao: number;
    rev: number;
}>;
/** Ativar/desativar e arquivar/desarquivar. Arquivar desativa e libera a rota; desarquivar com a rota ocupada → 409. */
export declare function setGuideStatus(id: string, input: {
    rev: number;
    ativo?: boolean;
    arquivado?: boolean;
}, actorId: string): Promise<{
    rev: number;
}>;
/** Guias de fábrica: o aviso da última falha (ou `null`). Nunca lança. */
export declare function ensureFactoryGuides(): Promise<string | null>;
/** Abre sozinho: nunca viu, ou a versão ativa foi publicada com "Mostrar de novo" e é posterior à vista. */
export declare function shouldAutoShow(view: {
    versaoVista: number;
} | null, active: {
    versao: number;
    reexibir: boolean;
}): boolean;
/**
 * Guia ativo da tela (pelo caminho real) e se ele abre sozinho. Numa aba com caminho próprio vale o guia da aba; sem
 * ele, o da tela (reserva). Nunca lança: erro vira "sem guia" e vai para o log.
 */
export declare function getCurrentGuide(caminho: string, userId: string): Promise<GuideCurrentDto>;
/** Versão ativa para reabrir pela lista de sessões (inativo, arquivado ou inexistente → 404). */
export declare function getRuntimeGuide(id: string): Promise<GuideRuntimeDto>;
/** Guia aberto de fato na tela (nunca no prefetch): grava "já viu" com a maior versão e chama `onOpened`. */
export declare function markGuideOpened<O = unknown>(id: string, versao: number, userId: string, companyId: string | null): Promise<O>;
/** Elementos do guia não encontrados na tela da pessoa: só os da versão ativa contam (aviso do editor). */
export declare function reportMissingTargets(id: string, versao: number, alvos: readonly string[]): Promise<{
    registrados: number;
}>;
export declare const testGuias: IntegrationTester;
/** Rotas da integração (`/api/integrations/guides/*`). Ver exige `view`; o resto, `edit`. */
export declare function guiasRoutes(): IntegrationRoute[];
export declare function guiasServer<O>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & GuiasServerOptions<O>): IntegrationServerAdapter;
