import { IntegrationId } from '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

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

export { AI_CUSTOM_INTEGRATION_PREFIX, AI_CUSTOM_PROVIDER_PREFIX, AI_CUSTOM_SLUG_PATTERN, AI_PROVIDERS, AI_PROVIDER_IDS, AI_REASONING_LEVELS, AI_TEXT_PROVIDER_IDS, type AiAgentDto, type AiBuiltinProviderId, type AiCustomProviderId, type AiModelDto, type AiProviderDef, type AiProviderId, type AiProviderStatusDto, type AiReasoningLevel, type AiSkillDto, type AiTextProviderId, GEMINI_THINKING_LEVELS, aiProviderOfIntegration, customAiIntegrationId, customAiProviderId, customSlugOf, customSlugOfIntegration, getAiProvider, isAiProviderId, isAiReasoningLevel, isAiTextProviderId, isCustomAiProviderId, knownCustomAiProviders, listAiProviders, setKnownCustomAiProviders };
