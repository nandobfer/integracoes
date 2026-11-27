import { AiProviderStatusDto, AiAgentDto, AiProviderId, AiModelDto, AiSkillDto } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/** Tipo da lista: modelos de texto (padrão) ou de embedding (só Gemini e OpenAI listam). */
type AiModelKind = "chat" | "embedding";
declare const AI_MODEL_KINDS: readonly ["chat", "embedding"];
/** O provedor lista modelos de embedding. */
declare const supportsEmbeddingModels: (providerId: AiProviderId) => boolean;
declare function clearAiCatalogCache(): void;
/** Situação dos provedores fixos e dos customizados. */
declare function getAiProviderStatuses(): Promise<AiProviderStatusDto[]>;
declare function listAiModels(providerId: AiProviderId, options?: {
    fresh?: boolean;
    signal?: AbortSignal;
    kind?: AiModelKind;
}): Promise<AiModelDto[]>;
declare function listAiAgents(options?: {
    fresh?: boolean;
    signal?: AbortSignal;
}): Promise<AiAgentDto[]>;
/** Skills instaladas no servidor OpenCode (cache curto, como os agentes). */
declare function listAiSkills(options?: {
    fresh?: boolean;
    signal?: AbortSignal;
}): Promise<AiSkillDto[]>;

export { AI_MODEL_KINDS, type AiModelKind, clearAiCatalogCache, getAiProviderStatuses, listAiAgents, listAiModels, listAiSkills, supportsEmbeddingModels };
