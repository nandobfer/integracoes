import type { ZodType } from "zod";
import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationsActor } from "../../server/runtime";
import type { IntegrationTester } from "../../server/tester";
import type { AiAgentCheck } from "../ia/agents/server";
import { type ModuleFallbackLogger } from "../shared/module-log";
import type { LandingDocument, LandingKitModel } from "./document/definition";
import { LANDING_AI_AGENTS, type LandingAiAgentKind, type LandingAbilities, type LandingDraftDto, type LandingEditorStateDto, type LandingOverviewDto, type LandingVersionDto } from "./index";
import { type LandingEditorDeps, type LandingEditorServerOptions } from "./server/editor";
import { type LandingFileStore } from "./server/files";
import { type LandingAiOptions } from "./server/ai";
export * from "./server/editor";
export * from "./server/css";
export * from "./server/sanitize";
export * from "./server/history";
export * from "./server/stores";
export * from "./server/locks";
export * from "./server/files";
export * from "./server/ai";
export { assertModelReadsFiles, parseJsonAnswer, type LandingAiFile, type LandingAiGenerate, type LandingAiGenerateInput } from "./server/ai-generate";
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
/** Estado do editor para quem já tem a capacidade de ver (tela e MCP): vigente, histórico, documento e rascunho. */
export declare function landingEditorState(deps: LandingEditorDeps, actor: IntegrationsActor, capacidades: LandingAbilities): Promise<LandingEditorStateDto>;
/** Restaura uma versão publicada no rascunho (`RESTAURAR`); 404 sem a versão. Quem chama confere a capacidade de editar. */
export declare function restoreLandingDraft(deps: LandingEditorDeps, versao: number, actor: IntegrationsActor): Promise<LandingDraftDto>;
/** Volta o rascunho à vigente (ou ao de fábrica) (`DESCARTAR`). Quem chama confere a capacidade de publicar. */
export declare function discardLandingDraft(deps: LandingEditorDeps, actor: IntegrationsActor, options?: {
    revisao?: number;
}): Promise<LandingDraftDto>;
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
/** Configuração dos agentes da landing (abas em Integrações › Agentes, servidas pelo app). */
export declare function getLandingAiSettings(kind: LandingAiAgentKind): Promise<{
    settings: {
        enabled: boolean;
        provider: string | null;
        model: string | null;
        agent: string | null;
        variant: string | null;
        temperature: number | null;
        maxOutputTokens: number | null;
        fallbacks: {
            model: string;
            variant: string | null;
        }[];
        instrucoes: string;
    };
    isDefault: boolean;
    disponivel: boolean;
    motivo: string | null;
}>;
export declare function updateLandingAiSettings(kind: LandingAiAgentKind, input: unknown, actor: IntegrationsActor): Promise<{
    settings: {
        enabled: boolean;
        provider: string | null;
        model: string | null;
        agent: string | null;
        variant: string | null;
        temperature: number | null;
        maxOutputTokens: number | null;
        fallbacks: {
            model: string;
            variant: string | null;
        }[];
        instrucoes: string;
    };
    isDefault: boolean;
    disponivel: boolean;
    motivo: string | null;
}>;
export { LANDING_AI_AGENTS };
/**
 * Rotas da configuração dos agentes da landing (`/api/integrations/landing-agents/:tipo`), para o app pendurar no hub
 * "Agentes" (`aiServerAdapters({ hub: { routes } })`): ver com a permissão de ver, gravar com a de editar o hub.
 */
export declare function landingAiSettingsRoutes(): IntegrationRoute[];
/**
 * Teste do hub "Agentes" para os agentes da landing (`aiServerAdapters({ agentsTester })`): para o Designer de bloco e o
 * Designer da página, confere se está ligado, se o provedor e o modelo estão escolhidos, se o provedor responde agora e
 * se o modelo, a variante e as reservas existem no catálogo dele. Verde com todos os ligados disponíveis, amarelo com
 * parte (ou nenhum ligado), vermelho com nenhum ligado disponível. Lê a configuração na hora do teste.
 */
export declare function landingAiAgentsTester(options?: {
    extraChecks?: readonly (() => Promise<readonly AiAgentCheck[]>)[];
}): IntegrationTester;
/** Disponibilidade do Designer de bloco e do Designer da página para o teste do hub (lida na hora). */
export declare function landingAiAgentChecks(): () => Promise<readonly AiAgentCheck[]>;
/** Gancho do agendador interno: libera as travas vencidas do editor (sem editor ou sem travas, nada). */
export declare function releaseExpiredLandingEditorLocks(): Promise<string[]>;
/** Rotas da integração (`/api/integrations/landing/versions`). Ver exige `view`; publicar, `edit`. */
export declare function landingRoutes(): IntegrationRoute[];
export declare function landingServer<C>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & LandingServerOptions<C>): IntegrationServerAdapter;
/** Configuração dos agentes pelo core de IA da biblioteca (`ai_feature_settings`, auditada como `FeatureIA`). */
export declare function landingAiCoreSettings(): Pick<LandingAiOptions, "loadSettings" | "saveSettings">;
/** Anexos dos pedidos à IA lidos do armazenamento de arquivos do editor (DOCX/ODT entram pelo PDF convertido). */
export declare function landingAiFileReader(files: LandingFileStore): NonNullable<LandingAiOptions["readFile"]>;
