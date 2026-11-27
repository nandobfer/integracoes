import { z } from "zod";
import { AI_PROVIDER_IDS, AI_TEXT_PROVIDER_IDS } from "./providers.js";
/** `custom-<slug>` de um provedor customizado (string com padrão: vira `pattern` no JSON Schema das ferramentas). */
const customProviderIdSchema = z.string().regex(/^custom-[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/, "Provedor de IA inválido");
/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
export const aiProviderIdSchema = z.union([z.enum(AI_PROVIDER_IDS), customProviderIdSchema]);
/** Provedor que gera texto (fixos de texto ou customizado). */
export const aiTextProviderIdSchema = z.union([z.enum(AI_TEXT_PROVIDER_IDS), customProviderIdSchema]);
/** Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. */
export function aiProviderIdIn(allowed) {
    return z.union([z.enum(allowed), customProviderIdSchema]);
}
