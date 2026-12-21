import { type AiAgentDto, type AiModelDto, type AiSkillDto, type AiProviderId, type AiProviderStatusDto } from "./providers";
/**
 * Tipo da lista: modelos de texto (padrão), de embedding (só Gemini e OpenAI listam) ou de decisão (OPE-268: Gemini,
 * OpenAI, Vercel AI Gateway e JEV; quem só tem saída estruturada, como a Anthropic, não lista).
 */
export type AiModelKind = "chat" | "embedding" | "decision";
export declare const AI_MODEL_KINDS: readonly ["chat", "embedding", "decision"];
/** O provedor lista modelos de embedding. */
export declare const supportsEmbeddingModels: (providerId: AiProviderId) => boolean;
/** O provedor lista modelos de decisão. */
export declare const supportsDecisionModels: (providerId: AiProviderId) => boolean;
export declare function clearAiCatalogCache(): void;
/** Situação dos provedores fixos e dos customizados. */
export declare function getAiProviderStatuses(): Promise<AiProviderStatusDto[]>;
export declare function listAiModels(providerId: AiProviderId, options?: {
    fresh?: boolean;
    signal?: AbortSignal;
    kind?: AiModelKind;
}): Promise<AiModelDto[]>;
export declare function listAiAgents(options?: {
    fresh?: boolean;
    signal?: AbortSignal;
}): Promise<AiAgentDto[]>;
/** Skills instaladas no servidor OpenCode (cache curto, como os agentes). */
export declare function listAiSkills(options?: {
    fresh?: boolean;
    signal?: AbortSignal;
}): Promise<AiSkillDto[]>;
