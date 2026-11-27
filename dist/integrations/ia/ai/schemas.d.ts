import { z } from "zod";
import { type AiProviderId, type AiTextProviderId } from "./providers";
/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
export declare const aiProviderIdSchema: z.ZodType<AiProviderId, AiProviderId>;
/** Provedor que gera texto (fixos de texto ou customizado). */
export declare const aiTextProviderIdSchema: z.ZodType<AiTextProviderId, AiTextProviderId>;
/**
 * Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. `error` troca a
 * mensagem de recusa (ex.: listando os provedores válidos).
 */
export declare function aiProviderIdIn<const T extends readonly [AiProviderId, ...AiProviderId[]]>(allowed: T, options?: {
    error?: string;
}): z.ZodType<T[number] | `custom-${string}`, T[number] | `custom-${string}`>;
/** Provedor de texto (fixos de texto ou customizado) com a mensagem de recusa do app. */
export declare function aiTextProviderIdWith(error: string): z.ZodType<AiTextProviderId, AiTextProviderId>;
