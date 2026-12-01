import { z } from "zod";
import { defineLibraryIntegration } from "../../core/definition.js";
/**
 * Integração "Termos e privacidade" (subpath `/termos`) — parte PURA: a definição, os schemas (os mesmos na tela e na
 * API), os DTOs e os textos de regra. Cada publicação gera uma versão imutável; a vigente é a maior publicada e todo
 * usuário precisa aceitá-la. O armazenamento (versões e aceite) é do app (`termosServer({ store })`).
 */
export const TERMOS_INTEGRATION_ID = "termos";
export const LEGAL_TEXT_MAX = 100_000;
export const LEGAL_NOTES_MAX = 500;
export const LEGAL_VERSION_OUTDATED_CODE = "LEGAL_VERSION_OUTDATED";
export const LEGAL_VERSION_OUTDATED_MESSAGE = "Há uma versão mais recente dos termos. Leia e aceite a versão atual.";
export const LEGAL_CONFLICT_MESSAGE = "Outra versão foi publicada ao mesmo tempo. Recarregue e revise.";
/** Evento no canal `private-integration-termos` (payload `{ versao }`). */
export const LEGAL_PUBLISHED_EVENT = "legal-published";
const legalText = (label) => z
    .string({ error: `Informe ${label}` })
    .trim()
    .min(1, `Informe ${label}`)
    .max(LEGAL_TEXT_MAX, `O texto excede ${LEGAL_TEXT_MAX.toLocaleString("pt-BR")} caracteres`);
/** Publicação de uma nova versão. */
export const legalPublishSchema = z.strictObject({
    termosDeUso: legalText("os termos de uso"),
    politicaPrivacidade: legalText("a política de privacidade"),
    notas: z.string().trim().max(LEGAL_NOTES_MAX, `Use no máximo ${LEGAL_NOTES_MAX} caracteres`).default(""),
});
/** Aceite: só a versão vigente vale. */
export const legalAcceptSchema = z.strictObject({ versao: z.number({ error: "Versão inválida" }).int("Versão inválida").positive("Versão inválida") });
export function termosIntegration(overrides = {}) {
    return defineLibraryIntegration({
        id: TERMOS_INTEGRATION_ID,
        name: "Termos e privacidade",
        description: "Termos de uso e política de privacidade, com versões e aceite obrigatório",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [],
        secretFields: [],
        ...overrides,
    });
}
