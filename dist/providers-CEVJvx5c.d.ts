import { a as IntegrationId } from './definition-ELfpJZ_a.js';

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

export type { AiProviderId as A, AiProviderStatusDto as a, AiModelDto as b, AiCustomProviderId as c, AiAgentDto as d, AiSkillDto as e };
