import { z } from 'zod';
import { IntegrationDefinition } from '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/**
 * Provedores de IA customizados (OpenAI compatible), criados pela tela "Adicionar provedor
 * customizado" (módulo PURO). Cada um vira uma integração-filha de "Inteligência Artificial" com
 * id `ai_custom_<slug>`, página `/<base>/ia/custom-<slug>` e provedor `custom-<slug>`. O cadastro
 * (nome, URL base e modelos manuais com preço opcional) fica em `ai_custom_providers`; a
 * configuração e o chaveiro ficam na mesma coleção das demais integrações.
 */
declare const AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider";
declare const AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated";
declare const AI_CUSTOM_PROVIDER_AUDIT_ENTITY = "ProvedorIACustomizado";
declare const AI_CUSTOM_NAME_MAX = 60;
declare const AI_CUSTOM_MODELS_MAX = 100;
interface AiCustomModel {
    id: string;
    label?: string;
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number;
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number;
}
interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdAt: string;
    updatedAt: string;
}
declare const aiCustomModelSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
    inputUsdPerM: z.ZodOptional<z.ZodNumber>;
    outputUsdPerM: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
declare const createAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodString;
    baseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    manualModels: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>;
declare const updateAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    baseUrl: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    manualModels: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>;
/** Slug a partir do nome: minúsculas sem acento, só letras, números e hífen (até 40). */
declare function slugifyCustomProviderName(value: string): string;
/** Slug único: acrescenta `-2`, `-3`... quando já existe. */
declare function uniqueCustomSlug(base: string, taken: ReadonlySet<string>): string;
/** Definição da integração-filha de um provedor customizado. */
declare function customProviderDefinition(provider: Pick<AiCustomProviderDto, "slug" | "name" | "baseUrl">): IntegrationDefinition;
/** Custo (US$) de uma geração pelo preço manual do modelo; `null` sem preço informado. */
declare function customModelCostUsd(model: AiCustomModel | undefined, inputTokens: number | null, outputTokens: number | null): number | null;

export { AI_CUSTOM_MODELS_MAX, AI_CUSTOM_NAME_MAX, AI_CUSTOM_PROVIDERS_UPDATED_EVENT, AI_CUSTOM_PROVIDER_AUDIT_ENTITY, AI_CUSTOM_PROVIDER_KIND, type AiCustomModel, type AiCustomProviderDto, type CreateAiCustomProviderInput, type UpdateAiCustomProviderInput, aiCustomModelSchema, createAiCustomProviderSchema, customModelCostUsd, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug, updateAiCustomProviderSchema };
