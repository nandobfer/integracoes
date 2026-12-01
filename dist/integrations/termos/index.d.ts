import { z } from "zod";
import { type IntegrationDefinition } from "../../core/definition";
import { LEGAL_NOTES_MAX, LEGAL_TEXT_MAX } from "./constants";
export * from "./ai-contract";
export { LEGAL_AI_INSTRUCTIONS_VERSION, legalAiGuide, legalAiInstructions } from "./ai-instructions";
export { LEGAL_NOTES_MAX, LEGAL_TEXT_MAX };
/**
 * Integração "Termos e privacidade" (subpath `/termos`) — parte PURA: a definição, os schemas (os mesmos na tela e na
 * API), os DTOs e os textos de regra. Cada publicação gera uma versão imutável; a vigente é a maior publicada e todo
 * usuário precisa aceitá-la. O armazenamento (versões e aceite) é do app (`termosServer({ store })`).
 */
export declare const TERMOS_INTEGRATION_ID = "termos";
export declare const LEGAL_VERSION_OUTDATED_CODE = "LEGAL_VERSION_OUTDATED";
export declare const LEGAL_VERSION_OUTDATED_MESSAGE = "H\u00E1 uma vers\u00E3o mais recente dos termos. Leia e aceite a vers\u00E3o atual.";
export declare const LEGAL_CONFLICT_MESSAGE = "Outra vers\u00E3o foi publicada ao mesmo tempo. Recarregue e revise.";
/** A vigente mudou depois da base esperada (`expectedCurrent`): nada é gravado. */
export declare const LEGAL_BASE_CHANGED_CODE = "LEGAL_BASE_CHANGED";
/** Evento no canal `private-integration-termos` (payload `{ versao }`). */
export declare const LEGAL_PUBLISHED_EVENT = "legal-published";
export interface LegalVersionSummary {
    versao: number;
    publicadoEm: string;
    publicadoPor: string;
    publicadoPorNome: string | null;
    notas: string;
}
export interface LegalVersionDto extends LegalVersionSummary {
    termosDeUso: string;
    politicaPrivacidade: string;
}
export interface LegalOverviewDto {
    vigente: LegalVersionDto | null;
    historico: LegalVersionSummary[];
}
/** O que o usuário logado precisa para aceitar a versão vigente. */
export interface MyLegalDto {
    vigente: LegalVersionDto | null;
    versaoAceita: number | null;
    aceitoEm: string | null;
    aceiteNecessario: boolean;
}
/** Publicação de uma nova versão. */
export declare const legalPublishSchema: z.ZodObject<{
    termosDeUso: z.ZodString;
    politicaPrivacidade: z.ZodString;
    notas: z.ZodDefault<z.ZodString>;
}, z.core.$strict>;
export type LegalPublishInput = z.input<typeof legalPublishSchema>;
/** Aceite: só a versão vigente vale. */
export declare const legalAcceptSchema: z.ZodObject<{
    versao: z.ZodNumber;
}, z.core.$strict>;
export declare function termosIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
