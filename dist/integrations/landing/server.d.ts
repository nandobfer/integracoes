import type { ZodType } from "zod";
import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationsActor } from "../../server/runtime";
import type { IntegrationTester } from "../../server/tester";
import { type ModuleFallbackLogger } from "../shared/module-log";
import type { LandingDocument, LandingKitModel } from "./document/model";
import { type LandingOverviewDto, type LandingVersionDto } from "./index";
import { type LandingEditorDeps, type LandingEditorServerOptions } from "./server/editor";
export * from "./server/editor";
export * from "./server/css";
export * from "./server/sanitize";
export * from "./server/history";
export * from "./server/stores";
export * from "./server/locks";
export * from "./server/files";
/**
 * Servidor da Landing Page: publicação de versões imutáveis (400 com o conteúdo igual ao da vigente, ou ao de fábrica
 * sem publicação; 409 quando outra publicação ganhou a corrida), leitura da vigente e do histórico e o conteúdo da
 * página pública, que NUNCA lança (banco fora do ar = conteúdo de fábrica). O app injeta o armazenamento, o schema e o
 * conteúdo de fábrica, os nomes de quem publicou e o resumo da auditoria.
 *
 * Com `editor` (documento por blocos do kit do app), há também o rascunho no servidor, o CSS compilado e as rotas do
 * editor (`landing/editor`, `landing/draft...`). Sem ele, tudo continua como antes (compatível com o Zaturno).
 */
export interface StoredLandingVersion {
    versao: number;
    conteudo: unknown;
    notas?: string | null;
    publicadoPor: string;
    publicadoEm: Date | string;
    /** CSS compilado da versão (editor por blocos). */
    css?: string | null;
    cssHash?: string | null;
}
export interface LandingStore {
    /** Versões da mais nova para a mais antiga (no máximo `limit`). */
    list(limit: number): Promise<StoredLandingVersion[]>;
    find(versao: number): Promise<StoredLandingVersion | null>;
    /** Cria a versão; `false` quando a versão já existe (outra publicação ganhou a corrida). */
    create(record: StoredLandingVersion): Promise<boolean>;
}
export interface LandingServerOptions<C = unknown> {
    store: LandingStore;
    /** Schema do conteúdo na publicação (o mesmo da tela e das ferramentas). */
    contentSchema: ZodType<C>;
    /** Leitura do que está gravado (pode completar versões antigas); padrão: `contentSchema`. */
    storedContentSchema?: ZodType<C>;
    /** Conteúdo de fábrica: vale sem publicação e no lugar de uma versão gravada inválida. */
    defaultContent: C;
    /** Mesmo conteúdo? Padrão: comparação estável depois do `contentSchema`. */
    same?(a: C, b: C): boolean;
    /** Resumo do conteúdo gravado na auditoria (nunca o conteúdo inteiro). */
    auditDetails?(content: C): Record<string, unknown>;
    publisherNames?(ids: string[]): Promise<Map<string, string>>;
    onPublished?(versao: number): Promise<void> | void;
    /** Entidade da auditoria (padrão `LandingPage`). */
    auditEntity?: string;
    notesMax?: number;
    /** Logger das leituras feitas fora da central (página pública). */
    logger?: ModuleFallbackLogger;
    /** Editor por blocos (prévia editável, rascunho no servidor). */
    editor?: LandingEditorServerOptions;
}
/** Opções de conteúdo do modo editor, derivadas do kit: schema do documento, leitura com migração e o de fábrica. */
export declare function landingEditorContentOptions(model: LandingKitModel): Pick<LandingServerOptions<LandingDocument>, "contentSchema" | "storedContentSchema" | "defaultContent">;
/** Registra as opções do módulo (o adaptador `landingServer` também registra). Leituras públicas não precisam da central. */
export declare function configureLandingServer<C>(options: LandingServerOptions<C>): void;
/**
 * Conteúdo da página pública: o da versão vigente ou, sem publicação, o de fábrica. NUNCA lança: com o banco fora do
 * ar a página continua no ar, com o conteúdo de fábrica.
 */
export declare function getCurrentLandingContent<C = unknown>(): Promise<C>;
/**
 * Conteúdo vigente e o CSS compilado da versão. Sem CSS gravado (conteúdo de fábrica ou versão do formato antigo), o
 * editor por blocos compila na hora (com cache por hash). NUNCA lança: sem banco ou sem compilador, CSS vazio.
 */
export declare function getCurrentLandingPage<C = unknown>(): Promise<{
    versao: number;
    conteudo: C;
    css: string;
}>;
export declare function getLandingVersion<C = unknown>(versao: number): Promise<LandingVersionDto<C> | null>;
/** Vigente + histórico (as 200 últimas), para o card da integração. */
export declare function getLandingOverview<C = unknown>(): Promise<LandingOverviewDto<C>>;
/**
 * Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. A página pública passa
 * a usar a nova versão no próximo carregamento.
 */
export declare function publishLandingVersion(input: {
    conteudo: unknown;
    notas: string;
    css?: string | null;
    cssHash?: string | null;
}, actorId: string, extraAudit?: Record<string, unknown>): Promise<{
    versao: number;
}>;
export declare const testLanding: IntegrationTester;
/** Dependências do editor a partir das opções registradas. */
export declare function landingEditorDeps(): LandingEditorDeps;
/**
 * Publica o rascunho GRAVADO (não o que o cliente manda). Guardas antes de qualquer escrita: revisão igual à revisada,
 * regras e schema, slots, conteúdo diferente do vigente e o CSS compilado. Depois: versão, auditoria, rascunho com a
 * nova base e os avisos em tempo real.
 */
export declare function publishLandingDraft(deps: LandingEditorDeps, input: {
    revisao: number;
    notas: string;
}, actor: IntegrationsActor): Promise<{
    versao: number;
}>;
/**
 * Imagem enviada no editor (rota PÚBLICA do app, `/api/landing/imagens/<id>`): só imagens, nunca anexos. `null` quando
 * não existe (ou não é imagem).
 */
export declare function getLandingImage(id: string): Promise<{
    body: Buffer;
    contentType: string;
} | null>;
/** Gancho do agendador interno: libera as travas vencidas do editor (sem editor ou sem travas, nada). */
export declare function releaseExpiredLandingEditorLocks(): Promise<string[]>;
/** Rotas da integração (`/api/integrations/landing/versions`). Ver exige `view`; publicar, `edit`. */
export declare function landingRoutes(): IntegrationRoute[];
export declare function landingServer<C>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & LandingServerOptions<C>): IntegrationServerAdapter;
