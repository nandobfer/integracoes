import { type OpenAIProvider } from "@ai-sdk/openai";
import { type AiModelDto } from "./providers";
import { type AiProviderKey } from "./api-keys";
/**
 * OpenAI — SOMENTE servidor. Lista de modelos pela REST `v1/models` (filtrada para modelos de
 * texto); geração pelo `@ai-sdk/openai` (Vercel AI SDK, API Responses).
 */
import { OPENAI_API_URL } from "./endpoints";
export { OPENAI_API_URL };
interface OpenaiModelRaw {
    id: string;
    created?: number;
}
/** Modelos de chat/texto: GPT, série o e ChatGPT, sem embedding, áudio, imagem, vídeo e moderação. */
export declare function isOpenaiTextModel(id: string): boolean;
/** Modelos que raciocinam: série o e GPT-5 em diante (exceto as variantes `-chat`). */
export declare function openaiSupportsReasoning(id: string): boolean;
export declare function toOpenaiModel(raw: OpenaiModelRaw): AiModelDto;
export declare function listOpenaiModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelos de embedding (`text-embedding-…`), para o Engramind. Sem variantes. */
export declare function listOpenaiEmbeddingModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Modelos de decisão (`v1/decisions`, OPE-268): a tabela, filtrada pela lista do provedor quando ela os traz. */
export declare function listOpenaiDecisionModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export declare function createOpenaiProvider(): Promise<{
    provider: OpenAIProvider;
    currentKeyId: () => string;
}>;
