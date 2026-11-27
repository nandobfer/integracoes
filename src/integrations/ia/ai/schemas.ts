import { z } from "zod"
import { AI_PROVIDER_IDS, AI_TEXT_PROVIDER_IDS, type AiProviderId, type AiTextProviderId } from "./providers"

/** `custom-<slug>` de um provedor customizado (string com padrão: vira `pattern` no JSON Schema das ferramentas). */
const customProviderIdSchema = z.string().regex(/^custom-[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/, "Provedor de IA inválido") as unknown as z.ZodType<`custom-${string}`, `custom-${string}`>

/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
export const aiProviderIdSchema: z.ZodType<AiProviderId, AiProviderId> = z.union([z.enum(AI_PROVIDER_IDS), customProviderIdSchema])

/** Provedor que gera texto (fixos de texto ou customizado). */
export const aiTextProviderIdSchema: z.ZodType<AiTextProviderId, AiTextProviderId> = z.union([z.enum(AI_TEXT_PROVIDER_IDS), customProviderIdSchema])

/** Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. */
export function aiProviderIdIn<const T extends readonly [AiProviderId, ...AiProviderId[]]>(allowed: T): z.ZodType<T[number] | `custom-${string}`, T[number] | `custom-${string}`> {
    return z.union([z.enum(allowed), customProviderIdSchema])
}
