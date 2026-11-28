import type { CronJobDeclaration, CronJobCapabilities } from "./crons";
import type { IntegrationDefinition } from "./definition";
/**
 * Registro de integrações de um app: a lista ordenada das definições (da biblioteca e do próprio
 * app). É o ponto único que a central, as rotas, a autorização dos canais e o agendador consomem.
 * Integrações criadas em tempo de execução (ex.: provedores de IA customizados) entram por
 * `withDynamic`, que devolve outro registro sem mudar o original.
 */
export declare const DEFAULT_INTEGRATIONS_BASE_PATH = "/integracoes";
export type IntegrationPathMatch = {
    kind: "list";
} | {
    kind: "integration";
    id: string;
    rest: string[];
} | {
    kind: "redirect";
    to: string;
};
export interface IntegrationRegistry {
    readonly basePath: string;
    /** Todas as integrações ativas (inclusive filhas), na ordem do registro. */
    all(): readonly IntegrationDefinition[];
    /** Integrações "Em desenvolvimento" (só a linha informativa). */
    inDevelopment(): readonly IntegrationDefinition[];
    get(id: string): IntegrationDefinition | undefined;
    require(id: string): IntegrationDefinition;
    has(id: string): boolean;
    /** Fora da lista principal: só as que não têm `parent`. */
    topLevel(): readonly IntegrationDefinition[];
    children(parentId: string): readonly IntegrationDefinition[];
    path(id: string): string;
    hasCustomPath(id: string): boolean;
    /** Interpreta os segmentos depois da base (`/integracoes/<...slug>`). */
    match(slug: readonly string[]): IntegrationPathMatch | null;
    /** Rotinas internas declaradas pelas integrações, na ordem do registro. */
    cronJobs(): readonly CronJobDeclaration[];
    cronJobCapabilities(jobId: string): CronJobCapabilities;
    withDynamic(extra: readonly IntegrationDefinition[]): IntegrationRegistry;
}
/** Ordem da lista: `order` crescente; sem `order`, depois das ordenadas, na ordem do registro (ordenação estável). */
export declare function sortByOrder(definitions: readonly IntegrationDefinition[]): readonly IntegrationDefinition[];
export declare function createIntegrationRegistry(options: {
    integrations: readonly IntegrationDefinition[];
    basePath?: string;
}): IntegrationRegistry;
