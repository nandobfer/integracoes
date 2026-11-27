import { z } from 'zod';
import { AiProviderId, AiTextProviderId } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
declare const aiProviderIdSchema: z.ZodCustom<AiProviderId, AiProviderId>;
/** Provedor que gera texto (fixos de texto ou customizado). */
declare const aiTextProviderIdSchema: z.ZodCustom<AiTextProviderId, AiTextProviderId>;
/** Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. */
declare function aiProviderIdIn<const T extends readonly AiProviderId[]>(allowed: T): z.ZodCustom<`custom-${string}` | T[number], `custom-${string}` | T[number]>;

export { aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema };
