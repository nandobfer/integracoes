/**
 * Provedores de IA (módulo PURO, usado pela tela e pelo servidor). Cada provedor é uma
 * integração-filha de "Provedores de IA" (`ai_providers`) no catálogo de integrações.
 */
import type { IntegrationId } from "../../../core/definition";
export declare const AI_PROVIDER_IDS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "vercel-gateway"];
/** Provedores fixos da biblioteca. */
export type AiBuiltinProviderId = (typeof AI_PROVIDER_IDS)[number];
/** Provedor customizado (OpenAI compatible) criado pela tela: `custom-<slug>`. */
export type AiCustomProviderId = `custom-${string}`;
export type AiProviderId = AiBuiltinProviderId | AiCustomProviderId;
/** Provedores fixos que geram texto (ex.: "Resumos de tarefas" e "Tags de tarefas"); os customizados também geram. */
export declare const AI_TEXT_PROVIDER_IDS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"];
export type AiTextProviderId = (typeof AI_TEXT_PROVIDER_IDS)[number] | AiCustomProviderId;
export declare const AI_CUSTOM_PROVIDER_PREFIX = "custom-";
export declare const AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_";
export declare const AI_CUSTOM_SLUG_PATTERN: RegExp;
export declare function isCustomAiProviderId(value: string): value is AiCustomProviderId;
export declare const customAiProviderId: (slug: string) => AiCustomProviderId;
export declare const customAiIntegrationId: (slug: string) => string;
export declare const customSlugOf: (id: AiCustomProviderId) => string;
export declare function customSlugOfIntegration(integrationId: string): string | null;
export interface AiProviderDef {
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
export declare const AI_PROVIDERS: readonly AiProviderDef[];
export declare function setKnownCustomAiProviders(list: readonly {
    slug: string;
    name: string;
}[]): void;
export declare function knownCustomAiProviders(): AiProviderDef[];
export declare function getAiProvider(id: AiProviderId): AiProviderDef;
/** Provedores fixos e os customizados conhecidos, nesta ordem. */
export declare function listAiProviders(): AiProviderDef[];
export declare function isAiProviderId(value: string): value is AiProviderId;
/** Provedor de texto? As features de texto só aceitam estes (o JEV fica de fora). */
export declare function isAiTextProviderId(value: string): value is AiTextProviderId;
export declare function aiProviderOfIntegration(integrationId: IntegrationId): AiProviderDef | undefined;
/** Modelo disponível num provedor. */
export interface AiModelDto {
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
    /** Modelo de decisão (OPE-268): responde perguntas tipadas com probabilidade, sem gerar texto. Ausente = texto. */
    modality?: "decision";
    /** Capacidades e limites do modelo de decisão (só quando `modality === "decision"`). */
    decision?: AiDecisionCapabilities;
}
/** Tipos de pergunta de decisão, no formato do JEV (`noul` = sim/não com probabilidade). */
export declare const AI_DECISION_QUESTION_TYPES: readonly ["noul", "score", "choice"];
export type AiDecisionQuestionType = (typeof AI_DECISION_QUESTION_TYPES)[number];
/** Capacidades de um modelo de decisão; limite ou preço desconhecido = `null`. */
export interface AiDecisionCapabilities {
    /** Tamanho máximo da entrada (estado + todas as perguntas), em tokens. */
    maxInputTokens: number | null;
    /** Tamanho máximo do estado + uma única pergunta, em tokens (só o JEV tem os dois limites). */
    maxQuestionTokens?: number | null;
    /** Perguntas por chamada. */
    maxQuestions: number | null;
    questionTypes: AiDecisionQuestionType[];
    /** A resposta traz a confiança de cada pergunta de nota ou escolha. */
    confidence: boolean;
    inputPricePerMillionUsd: number | null;
    /**
     * Faixas do preço de entrada pelo tamanho da entrada: a faixa de maior `minTokens` alcançada vale para a entrada
     * inteira (ex.: `gpt-6-luna`, US$ 0,20/M a partir de 272.001 tokens). Sem faixas, vale `inputPricePerMillionUsd`.
     */
    inputPriceTiers?: AiDecisionPriceTier[];
    /** Preço fixo por chamada (alguns modelos do Gateway). */
    requestPriceUsd: number | null;
}
export interface AiDecisionPriceTier {
    /** Primeira contagem de tokens de entrada da faixa. */
    minTokens: number;
    pricePerMillionUsd: number;
}
/** Modalidade de uma escolha de modelo: texto (padrão) ou decisão. */
export type AiModelModality = "text" | "decision";
/** Provedores fixos com modelos de decisão. */
export declare const AI_DECISION_PROVIDER_IDS: readonly ["gemini", "openai", "vercel-gateway", "jev"];
export type AiDecisionProviderId = (typeof AI_DECISION_PROVIDER_IDS)[number];
export declare function isAiDecisionProviderId(value: string): value is AiDecisionProviderId;
/** Agente primário do servidor OpenCode. */
export interface AiAgentDto {
    id: string;
    name: string;
    description: string | null;
}
/** Skill instalada no servidor OpenCode (o conteúdo fica no servidor; `empty` = conteúdo em branco). */
export interface AiSkillDto {
    id: string;
    name: string;
    description: string | null;
    path: string;
    empty: boolean;
}
/** Situação de um provedor para escolha nas features. */
export interface AiProviderStatusDto {
    id: AiProviderId;
    integrationId: IntegrationId;
    name: string;
    configured: boolean;
    /** Configurado e com o último teste verde ou amarelo. */
    connected: boolean;
}
export declare const GEMINI_THINKING_LEVELS: readonly ["low", "medium", "high"];
/** Níveis de raciocínio (opção `reasoning` da AI SDK) dos modelos que raciocinam na Anthropic, OpenAI e DeepSeek. */
export declare const AI_REASONING_LEVELS: readonly ["low", "medium", "high"];
export type AiReasoningLevel = (typeof AI_REASONING_LEVELS)[number];
export declare function isAiReasoningLevel(value: string): value is AiReasoningLevel;
