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
/**
 * Identificador do usuário final no corpo das gerações (OPE-251): ligado, toda chamada leva `[field]: sha256(id)`, com o
 * id cru informado pelo app (`endUser` da chamada ou o gancho `endUserId` de `configureIaServer`) ou, sem ele, o id do
 * próprio provedor.
 */
export interface AiCustomEndUserId {
    enabled: boolean;
    /** Nome do campo no corpo (padrão `safety_identifier`). */
    field: string;
}
export interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    /** JSON mesclado no corpo de toda geração; `null` = nenhum. */
    extraBody: Record<string, unknown> | null;
    endUserId: AiCustomEndUserId;
    createdAt: string;
    updatedAt: string;
}
export declare const AI_CUSTOM_END_USER_FIELD_DEFAULT = "safety_identifier";
export declare const AI_CUSTOM_EXTRA_BODY_MAX_BYTES: number;
/** Chaves do corpo que os parâmetros extras não podem trazer (o SDK é quem monta). */
export declare const AI_CUSTOM_RESERVED_BODY_KEYS: readonly ["model", "messages", "stream", "stream_options", "tools", "tool_choice"];
export declare const AI_CUSTOM_END_USER_FIELD_PATTERN: RegExp;
export declare const DEFAULT_AI_CUSTOM_END_USER_ID: AiCustomEndUserId;
/**
 * Valida e normaliza os parâmetros extras: objeto JSON (sem array nem valor solto), até 8 KB serializado; `{}` e
 * vazio viram `null`. Devolve a mensagem pt-BR do problema.
 */
export declare function normalizeExtraBody(value: unknown): {
    ok: true;
    value: Record<string, unknown> | null;
} | {
    ok: false;
    message: string;
};
/** Texto do campo JSON do formulário → parâmetros extras (vazio = nenhum). */
export declare function parseExtraBodyText(text: string): {
    ok: true;
    value: Record<string, unknown> | null;
} | {
    ok: false;
    message: string;
};
/** Chave dos parâmetros extras que conflita com o corpo do SDK ou com o campo do identificador; `null` sem conflito. */
export declare function extraBodyConflict(extraBody: Record<string, unknown> | null | undefined, endUserId: AiCustomEndUserId | null | undefined): string | null;
export declare const AI_CUSTOM_REDACTED = "[valor oculto]";
/**
 * Valores do corpo que não podem sair em erro nem log: o identificador (hash) e os textos dos parâmetros extras (folhas
 * de texto com 4+ caracteres, para não apagar palavras comuns de uma mensagem). Do maior para o menor.
 */
export declare function customRequestSensitiveValues(extraBody: Record<string, unknown> | null, identifier: string | null): string[];
/** Troca cada valor sensível do texto por `[valor oculto]`. */
export declare function redactCustomRequestValues(text: string, values: readonly string[]): string;
/**
 * Corpo final de uma geração: os parâmetros extras, por cima os campos do SDK com valor definido (um `undefined` do
 * SDK não apaga um extra) e, por último, o identificador do usuário final (já em hash).
 */
export declare function mergeCustomRequestBody(args: Record<string, unknown>, options: {
    extraBody: Record<string, unknown> | null;
    identifier: {
        field: string;
        value: string;
    } | null;
}): Record<string, unknown>;
export declare const aiCustomModelSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
    inputUsdPerM: z.ZodOptional<z.ZodNumber>;
    outputUsdPerM: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const aiCustomEndUserIdSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    field: z.ZodDefault<z.ZodString>;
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
    extraBody: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<Record<string, unknown> | null, unknown>>>;
    endUserId: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        field: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>;
/** Na edição parcial, o conflito com o campo do identificador gravado é conferido de novo no servidor. */
export declare const updateAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    baseUrl: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    manualModels: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
    extraBody: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<Record<string, unknown> | null, unknown>>>;
    endUserId: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        field: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>;
/** Formulário do diálogo: o JSON entra como texto (`extraBodyText`) e vira o `extraBody` do mesmo schema da API. */
export declare const customProviderFormSchema: z.ZodObject<{
    name: z.ZodString;
    baseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    manualModels: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
    endUserId: z.ZodObject<{
        enabled: z.ZodBoolean;
        field: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>;
    extraBodyText: z.ZodString;
}, z.core.$strip>;
/** Slug a partir do nome: minúsculas sem acento, só letras, números e hífen (até 40). */
export declare function slugifyCustomProviderName(value: string): string;
/** Slug único: acrescenta `-2`, `-3`... quando já existe. */
export declare function uniqueCustomSlug(base: string, taken: ReadonlySet<string>): string;
/** Definição da integração-filha de um provedor customizado. */
export declare function customProviderDefinition(provider: Pick<AiCustomProviderDto, "slug" | "name" | "baseUrl">): IntegrationDefinition;
/** Custo (US$) de uma geração pelo preço manual do modelo; `null` sem preço informado. */
export declare function customModelCostUsd(model: AiCustomModel | undefined, inputTokens: number | null, outputTokens: number | null): number | null;
