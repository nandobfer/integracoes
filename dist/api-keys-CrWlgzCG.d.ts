import { q as IntegrationId } from './definition-CqogNkQ0.js';
import { z } from 'zod';

/**
 * Provedores de IA (módulo PURO, usado pela tela e pelo servidor). Cada provedor é uma
 * integração-filha de "Inteligência Artificial" (`ai`) no catálogo de integrações.
 */

declare const AI_PROVIDER_IDS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Provedores fixos da biblioteca. */
type AiBuiltinProviderId = (typeof AI_PROVIDER_IDS)[number];
/** Provedor customizado (OpenAI compatible) criado pela tela: `custom-<slug>`. */
type AiCustomProviderId = `custom-${string}`;
type AiProviderId = AiBuiltinProviderId | AiCustomProviderId;
/** Provedores fixos que geram texto (ex.: "Resumos de tarefas" e "Tags de tarefas"); os customizados também geram. */
declare const AI_TEXT_PROVIDER_IDS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
type AiTextProviderId = (typeof AI_TEXT_PROVIDER_IDS)[number] | AiCustomProviderId;
declare const AI_CUSTOM_PROVIDER_PREFIX = "custom-";
declare const AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_";
declare const AI_CUSTOM_SLUG_PATTERN: RegExp;
declare function isCustomAiProviderId(value: string): value is AiCustomProviderId;
declare const customAiProviderId: (slug: string) => AiCustomProviderId;
declare const customAiIntegrationId: (slug: string) => string;
declare const customSlugOf: (id: AiCustomProviderId) => string;
declare function customSlugOfIntegration(integrationId: string): string | null;
interface AiProviderDef {
    readonly id: AiProviderId;
    readonly integrationId: IntegrationId;
    readonly name: string;
    /** Gera texto para as features do app (streaming). O JEV decide de forma estruturada e não gera texto. */
    readonly supportsTextGeneration: boolean;
    /** Aceita temperatura e máximo de tokens (o OpenCode ignora parâmetros de amostragem). */
    readonly supportsSampling: boolean;
    /** Sessões rodam com um agente do servidor (OpenCode). */
    readonly supportsAgent: boolean;
    /** Rótulo da escolha de "variante" do modelo. */
    readonly variantLabel: string;
}
declare const AI_PROVIDERS: readonly AiProviderDef[];
declare function setKnownCustomAiProviders(list: readonly {
    slug: string;
    name: string;
}[]): void;
declare function knownCustomAiProviders(): AiProviderDef[];
declare function getAiProvider(id: AiProviderId): AiProviderDef;
/** Provedores fixos e os customizados conhecidos, nesta ordem. */
declare function listAiProviders(): AiProviderDef[];
declare function isAiProviderId(value: string): value is AiProviderId;
/** Provedor de texto? As features de texto só aceitam estes (o JEV fica de fora). */
declare function isAiTextProviderId(value: string): value is AiTextProviderId;
declare function aiProviderOfIntegration(integrationId: IntegrationId): AiProviderDef | undefined;
/** Modelo disponível num provedor. */
interface AiModelDto {
    /** Id usado na chamada (OpenCode: `provedor/modelo`; Gemini: `gemini-…`). */
    id: string;
    name: string;
    /** Variantes aceitas (OpenCode: `variants` do modelo; Gemini: níveis de thinking; Anthropic, OpenAI e DeepSeek: nível de raciocínio; OpenCode Go e Command Code: esforços do próprio modelo). */
    variants: string[];
    /** Grupo exibido na lista (OpenCode: provedor de origem). */
    group: string | null;
    contextWindow: number | null;
    /** Sem custo por token (ex.: modelos gratuitos do OpenCode Zen). */
    free: boolean;
    /** Tipos de entrada aceitos (OpenCode Go e Command Code: `text`, `image/png`, `application/pdf`...). */
    inputModalities?: string[];
}
/** Agente primário do servidor OpenCode. */
interface AiAgentDto {
    id: string;
    name: string;
    description: string | null;
}
/** Skill instalada no servidor OpenCode (o conteúdo fica no servidor; `empty` = conteúdo em branco). */
interface AiSkillDto {
    id: string;
    name: string;
    description: string | null;
    path: string;
    empty: boolean;
}
/** Situação de um provedor para escolha nas features. */
interface AiProviderStatusDto {
    id: AiProviderId;
    integrationId: IntegrationId;
    name: string;
    configured: boolean;
    /** Configurado e com o último teste verde ou amarelo. */
    connected: boolean;
}
declare const GEMINI_THINKING_LEVELS: readonly ["low", "medium", "high"];
/** Níveis de raciocínio (opção `reasoning` da AI SDK) dos modelos que raciocinam na Anthropic, OpenAI e DeepSeek. */
declare const AI_REASONING_LEVELS: readonly ["low", "medium", "high"];
type AiReasoningLevel = (typeof AI_REASONING_LEVELS)[number];
declare function isAiReasoningLevel(value: string): value is AiReasoningLevel;

declare const aiKeyBillingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"usage">;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"subscription">;
    amount: z.ZodNumber;
    currency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    renewalDay: z.ZodNumber;
    iofPercent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"credits">;
    faceValueUsd: z.ZodNumber;
    paidAmount: z.ZodNumber;
    paidCurrency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    startsAt: z.ZodNullable<z.ZodString>;
    expiresAt: z.ZodNullable<z.ZodString>;
    exhaustedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>], "mode">;
type AiKeyBilling = z.infer<typeof aiKeyBillingSchema>;

/**
 * Chaves de API nomeadas dos provedores de IA (OPE-155) — módulo PURO (tela e API). Cada provedor por
 * API key tem várias chaves, **várias em uso** (rodízio, OPE-179) e **uma principal**; o segredo nunca
 * volta ao navegador (o DTO não o carrega).
 */
/** Provedores com chaveiro: todos os de API key (OpenCode Go desde a OPE-156); o OpenCode no host usa a senha do `opencode serve` e fica fora. */
declare const AI_API_KEY_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Os provedores customizados também usam o chaveiro. */
type AiApiKeyProviderId = (typeof AI_API_KEY_PROVIDER_IDS)[number] | AiCustomProviderId;
declare function isAiApiKeyProviderId(value: string): value is AiApiKeyProviderId;
/** Provedores com plano de cobrança na chave (OPE-203): os que geram texto (o JEV fica fora). */
declare const AI_BILLING_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
declare function hasKeyBilling(provider: AiApiKeyProviderId): boolean;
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
/** Evento Pusher (`private-app`) quando o chaveiro de um provedor muda. Payload `{ provider }`. */
declare const AI_PROVIDER_KEYS_UPDATED_EVENT = "ai-provider-keys-updated";

export { type AiProviderId as A, getAiProvider as B, hasKeyBilling as C, isAiApiKeyProviderId as D, isAiProviderId as E, isAiReasoningLevel as F, GEMINI_THINKING_LEVELS as G, isAiTextProviderId as H, isCustomAiProviderId as I, knownCustomAiProviders as J, listAiProviders as K, setKnownCustomAiProviders as L, type AiApiKeyProviderId as a, type AiTextProviderId as b, AI_API_KEY_PROVIDER_IDS as c, AI_BILLING_PROVIDER_IDS as d, AI_CUSTOM_INTEGRATION_PREFIX as e, AI_CUSTOM_PROVIDER_PREFIX as f, AI_CUSTOM_SLUG_PATTERN as g, AI_PROVIDERS as h, AI_PROVIDER_IDS as i, AI_PROVIDER_KEYS_UPDATED_EVENT as j, AI_REASONING_LEVELS as k, AI_TEXT_PROVIDER_IDS as l, type AiAgentDto as m, type AiApiKeyDto as n, type AiBuiltinProviderId as o, type AiCustomProviderId as p, type AiModelDto as q, type AiProviderDef as r, type AiProviderStatusDto as s, type AiReasoningLevel as t, type AiSkillDto as u, aiProviderOfIntegration as v, customAiIntegrationId as w, customAiProviderId as x, customSlugOf as y, customSlugOfIntegration as z };
