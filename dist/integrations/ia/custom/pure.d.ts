import { z } from "zod";
import { type IntegrationDefinition } from "../../../core/definition";
/**
 * Provedores de IA customizados (OpenAI compatible), criados pela tela "Adicionar provedor
 * customizado" (módulo PURO). Cada um vira uma integração-filha de "Provedores de IA" com
 * id `ai_custom_<slug>`, página `/<base>/provedores-ia/custom-<slug>` (o antigo `ia/custom-<slug>` redireciona) e
 * provedor `custom-<slug>`. O cadastro
 * (nome, URL base e modelos manuais com preço opcional) fica em `ai_custom_providers`; a
 * configuração e o chaveiro ficam na mesma coleção das demais integrações.
 */
export declare const AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider";
export declare const AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated";
export declare const AI_CUSTOM_PROVIDER_AUDIT_ENTITY = "ProvedorIACustomizado";
export declare const AI_CUSTOM_NAME_MAX = 60;
export declare const AI_CUSTOM_MODELS_MAX = 100;
export interface AiCustomModel {
    id: string;
    label?: string;
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number;
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number;
}
/** Um lugar do app que usa o provedor customizado (feature, agente ou reserva), com o link da configuração. */
export interface AiCustomProviderUsage {
    label: string;
    href: string | null;
}
export interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdAt: string;
    updatedAt: string;
}
export declare const aiCustomModelSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
    inputUsdPerM: z.ZodOptional<z.ZodNumber>;
    outputUsdPerM: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const createAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodString;
    baseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    manualModels: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>;
export declare const updateAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    baseUrl: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    manualModels: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>;
/** Slug a partir do nome: minúsculas sem acento, só letras, números e hífen (até 40). */
export declare function slugifyCustomProviderName(value: string): string;
/** Slug único: acrescenta `-2`, `-3`... quando já existe. */
export declare function uniqueCustomSlug(base: string, taken: ReadonlySet<string>): string;
/** Definição da integração-filha de um provedor customizado. */
export declare function customProviderDefinition(provider: Pick<AiCustomProviderDto, "slug" | "name" | "baseUrl">): IntegrationDefinition;
/** Custo (US$) de uma geração pelo preço manual do modelo; `null` sem preço informado. */
export declare function customModelCostUsd(model: AiCustomModel | undefined, inputTokens: number | null, outputTokens: number | null): number | null;
