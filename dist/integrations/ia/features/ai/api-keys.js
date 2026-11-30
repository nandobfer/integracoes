import { z } from "zod";
import { isCustomAiProviderId } from "../../ai/providers.js";
/**
 * Chaves de API nomeadas dos provedores de IA (OPE-155) — módulo PURO (tela e API). Cada provedor por
 * API key tem várias chaves, **várias em uso** (rodízio, OPE-179) e **uma principal**; o segredo nunca
 * volta ao navegador (o DTO não o carrega).
 */
/** Provedores com chaveiro: todos os de API key (OpenCode Go desde a OPE-156); o OpenCode no host usa a senha do `opencode serve` e fica fora. */
export const AI_API_KEY_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "vercel-gateway"];
export function isAiApiKeyProviderId(value) {
    return AI_API_KEY_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
/** Provedores com plano de cobrança na chave (OPE-203): os que geram texto (o JEV fica fora). */
export const AI_BILLING_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"];
export function hasKeyBilling(provider) {
    return AI_BILLING_PROVIDER_IDS.includes(provider) || isCustomAiProviderId(provider);
}
export const AI_API_KEY_NAME_MAX = 60;
export const AI_API_KEY_SECRET_MAX = 4096;
const name = z.string().trim().min(1, "Informe um nome para a chave").max(AI_API_KEY_NAME_MAX, `Use no máximo ${AI_API_KEY_NAME_MAX} caracteres`);
const secret = z.string().trim().min(1, "Cole o segredo da chave de API").max(AI_API_KEY_SECRET_MAX, "Segredo longo demais");
export const createAiApiKeySchema = z.object({ name, secret });
export const renameAiApiKeySchema = z.object({ name });
export const replaceAiApiKeySecretSchema = z.object({ secret });
/** PATCH de uma chave: renomear e/ou substituir o segredo (ao menos um). */
export const updateAiApiKeySchema = z
    .object({ name: name.optional(), secret: secret.optional() })
    .refine((input) => input.name !== undefined || input.secret !== undefined, { message: "Informe o nome ou o novo segredo" });
/** Pôr ou tirar uma chave do rodízio (`PATCH .../keys/[keyId]/selection`). */
export const aiApiKeySelectionSchema = z.object({ selected: z.boolean({ error: "Informe se a chave fica em uso" }) });
/** Evento Pusher (`private-app`) quando o chaveiro de um provedor muda. Payload `{ provider }`. */
export const AI_PROVIDER_KEYS_UPDATED_EVENT = "ai-provider-keys-updated";
