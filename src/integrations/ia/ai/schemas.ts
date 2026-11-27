import { z } from "zod"
import { AI_PROVIDER_IDS, AI_TEXT_PROVIDER_IDS, type AiProviderId, type AiTextProviderId } from "./providers"

/** `custom-<slug>` de um provedor customizado (string com padrão: vira `pattern` no JSON Schema das ferramentas). */
const CUSTOM_PROVIDER_ID = /^custom-[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/
const customProviderId = (error = "Provedor de IA inválido") => z.string().regex(CUSTOM_PROVIDER_ID, error) as unknown as z.ZodType<`custom-${string}`, `custom-${string}`>
const customProviderIdSchema = customProviderId()

/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
export const aiProviderIdSchema: z.ZodType<AiProviderId, AiProviderId> = z.union([z.enum(AI_PROVIDER_IDS), customProviderIdSchema])

/** Provedor que gera texto (fixos de texto ou customizado). */
export const aiTextProviderIdSchema: z.ZodType<AiTextProviderId, AiTextProviderId> = z.union([z.enum(AI_TEXT_PROVIDER_IDS), customProviderIdSchema])

/**
 * Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. `error` troca a
 * mensagem de recusa (ex.: listando os provedores válidos).
 */
export function aiProviderIdIn<const T extends readonly [AiProviderId, ...AiProviderId[]]>(allowed: T, options: { error?: string } = {}): z.ZodType<T[number] | `custom-${string}`, T[number] | `custom-${string}`> {
    if (!options.error) return z.union([z.enum(allowed), customProviderIdSchema])
    return z.union([z.enum(allowed, { error: options.error }), customProviderId(options.error)], { error: options.error })
}

/** Provedor de texto (fixos de texto ou customizado) com a mensagem de recusa do app. */
export function aiTextProviderIdWith(error: string): z.ZodType<AiTextProviderId, AiTextProviderId> {
    return z.union([z.enum(AI_TEXT_PROVIDER_IDS, { error }), customProviderId(error)], { error })
}
