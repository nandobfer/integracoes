import { z } from "zod"
import { AI_PROVIDER_IDS, AI_TEXT_PROVIDER_IDS, isCustomAiProviderId, type AiProviderId, type AiTextProviderId } from "./providers"

/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
export const aiProviderIdSchema = z.custom<AiProviderId>((value) => typeof value === "string" && ((AI_PROVIDER_IDS as readonly string[]).includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inválido" })

/** Provedor que gera texto (fixos de texto ou customizado). */
export const aiTextProviderIdSchema = z.custom<AiTextProviderId>((value) => typeof value === "string" && ((AI_TEXT_PROVIDER_IDS as readonly string[]).includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inválido" })

/** Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. */
export function aiProviderIdIn<const T extends readonly AiProviderId[]>(allowed: T) {
    return z.custom<T[number] | `custom-${string}`>((value) => typeof value === "string" && ((allowed as readonly string[]).includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inválido" })
}
