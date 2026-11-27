import { z } from 'zod';
import { c as AiCustomProviderId } from './providers-CEVJvx5c.js';
import { a as AiKeyBilling } from './schemas-B6jUdScO.js';

/**
 * Chaves de API nomeadas dos provedores de IA (OPE-155) — módulo PURO (tela e API). Cada provedor por
 * API key tem várias chaves, **várias em uso** (rodízio, OPE-179) e **uma principal**; o segredo nunca
 * volta ao navegador (o DTO não o carrega).
 */
/** Provedores com chaveiro: todos os de API key (OpenCode Go desde a OPE-156); o OpenCode no host usa a senha do `opencode serve` e fica fora. */
declare const AI_API_KEY_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Os provedores customizados também usam o chaveiro. */
type AiApiKeyProviderId = (typeof AI_API_KEY_PROVIDER_IDS)[number] | AiCustomProviderId;
/** PATCH de uma chave: renomear e/ou substituir o segredo (ao menos um). */
declare const updateAiApiKeySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    secret: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
type UpdateAiApiKeyInput = z.infer<typeof updateAiApiKeySchema>;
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

export type { AiApiKeyProviderId as A, UpdateAiApiKeyInput as U, AiApiKeyDto as a };
