import { z } from 'zod';
import { AiCustomProviderId } from '../../ai/providers.js';
import { AiKeyBilling } from '../ai-billing/schemas.js';
import '../../../../core/definition.js';
import '../../../../core/crons.js';
import '../../../../core/schedule.js';
import '../../../../core/fields.js';

/**
 * Chaves de API nomeadas dos provedores de IA (OPE-155) — módulo PURO (tela e API). Cada provedor por
 * API key tem várias chaves, **várias em uso** (rodízio, OPE-179) e **uma principal**; o segredo nunca
 * volta ao navegador (o DTO não o carrega).
 */
/** Provedores com chaveiro: todos os de API key (OpenCode Go desde a OPE-156); o OpenCode no host usa a senha do `opencode serve` e fica fora. */
declare const AI_API_KEY_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Os provedores customizados também usam o chaveiro. */
type AiApiKeyProviderId = (typeof AI_API_KEY_PROVIDER_IDS)[number] | AiCustomProviderId;
declare function isAiApiKeyProviderId(value: string): value is AiApiKeyProviderId;
/** Provedores com plano de cobrança na chave (OPE-203): os que geram texto (o JEV fica fora). */
declare const AI_BILLING_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
declare function hasKeyBilling(provider: AiApiKeyProviderId): boolean;
declare const AI_API_KEY_NAME_MAX = 60;
declare const AI_API_KEY_SECRET_MAX = 4096;
declare const createAiApiKeySchema: z.ZodObject<{
    name: z.ZodString;
    secret: z.ZodString;
}, z.core.$strip>;
type CreateAiApiKeyInput = z.infer<typeof createAiApiKeySchema>;
declare const renameAiApiKeySchema: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strip>;
type RenameAiApiKeyInput = z.infer<typeof renameAiApiKeySchema>;
declare const replaceAiApiKeySecretSchema: z.ZodObject<{
    secret: z.ZodString;
}, z.core.$strip>;
type ReplaceAiApiKeySecretInput = z.infer<typeof replaceAiApiKeySecretSchema>;
/** PATCH de uma chave: renomear e/ou substituir o segredo (ao menos um). */
declare const updateAiApiKeySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    secret: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
type UpdateAiApiKeyInput = z.infer<typeof updateAiApiKeySchema>;
/** Pôr ou tirar uma chave do rodízio (`PATCH .../keys/[keyId]/selection`). */
declare const aiApiKeySelectionSchema: z.ZodObject<{
    selected: z.ZodBoolean;
}, z.core.$strip>;
type AiApiKeySelectionInput = z.infer<typeof aiApiKeySelectionSchema>;
interface AiApiKeyDto {
    id: string;
    name: string;
    /** Em uso: entra no rodízio das gerações (OPE-179). */
    active: boolean;
    /** Principal (uma por provedor): Engramind, teste do provedor e "Todas" da assinatura do Go. Sempre em uso. */
    primary: boolean;
    /** Plano de cobrança (OPE-203); sem plano salvo = pago por uso. */
    billing: AiKeyBilling;
    /** Avisos do plano (créditos vencidos/esgotados, assinatura com valores diferentes na mesma conta). */
    billingNotices: string[];
    createdAt: string;
    updatedAt: string;
}
/** Evento Pusher (`private-app`) quando o chaveiro de um provedor muda. Payload `{ provider }`. */
declare const AI_PROVIDER_KEYS_UPDATED_EVENT = "ai-provider-keys-updated";

export { AI_API_KEY_NAME_MAX, AI_API_KEY_PROVIDER_IDS, AI_API_KEY_SECRET_MAX, AI_BILLING_PROVIDER_IDS, AI_PROVIDER_KEYS_UPDATED_EVENT, type AiApiKeyDto, type AiApiKeyProviderId, type AiApiKeySelectionInput, type CreateAiApiKeyInput, type RenameAiApiKeyInput, type ReplaceAiApiKeySecretInput, type UpdateAiApiKeyInput, aiApiKeySelectionSchema, createAiApiKeySchema, hasKeyBilling, isAiApiKeyProviderId, renameAiApiKeySchema, replaceAiApiKeySecretSchema, updateAiApiKeySchema };
