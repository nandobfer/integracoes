import { z, type ZodType } from "zod";
import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Landing Page" (subpath `/landing`) — parte PURA: a definição, o schema da publicação (montado a partir do
 * schema de conteúdo do app, o mesmo na tela, na API e nas ferramentas), os DTOs e os textos de regra. Cada publicação
 * gera uma versão imutável com o conteúdo inteiro; a vigente é a maior publicada e, sem publicação, vale o conteúdo de
 * fábrica do app. O formato do conteúdo e o armazenamento são do app (`landingServer({ store, contentSchema, ... })`).
 */
export * from "./document";
export * from "./editor-contract";
export declare const LANDING_INTEGRATION_ID = "landing";
export declare const LANDING_NOTES_MAX = 500;
export declare const LANDING_UNCHANGED_MESSAGE = "O conte\u00FAdo \u00E9 igual ao da vers\u00E3o vigente.";
export declare const LANDING_CONFLICT_MESSAGE = "Outra vers\u00E3o foi publicada ao mesmo tempo. Recarregue e revise.";
/** Evento no canal `private-integration-landing` (payload `{ versao }`). */
export declare const LANDING_PUBLISHED_EVENT = "landing-published";
export interface LandingVersionSummary {
    versao: number;
    publicadoEm: string;
    publicadoPor: string;
    publicadoPorNome: string | null;
    notas: string;
}
export interface LandingVersionDto<C = unknown> extends LandingVersionSummary {
    conteudo: C;
}
export interface LandingOverviewDto<C = unknown> {
    /** `null` sem publicação: a página usa o conteúdo de fábrica. */
    vigente: LandingVersionDto<C> | null;
    historico: LandingVersionSummary[];
}
/** Publicação de uma nova versão: o conteúdo inteiro (schema do app) e o resumo das mudanças. */
export declare function landingPublishSchemaFor<S extends ZodType>(contentSchema: S, notesMax?: number): z.ZodObject<{
    conteudo: S;
    notas: z.ZodDefault<z.ZodString>;
}, z.core.$strict>;
/** Mesmo conteúdo? Comparação estável depois do schema (chaves sempre na mesma ordem e textos já sem espaços). */
export declare function sameContentBySchema(schema: ZodType, a: unknown, b: unknown): boolean;
export declare function landingIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
