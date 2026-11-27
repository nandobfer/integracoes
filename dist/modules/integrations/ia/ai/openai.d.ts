import { OpenAIProvider } from '@ai-sdk/openai';
import { AiModelDto } from './providers.js';
import { AiProviderKey } from './api-keys.js';
export { OPENAI_API_URL } from './endpoints.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

interface OpenaiModelRaw {
    id: string;
    created?: number;
}
/** Modelos de chat/texto: GPT, série o e ChatGPT, sem embedding, áudio, imagem, vídeo e moderação. */
declare function isOpenaiTextModel(id: string): boolean;
/** Modelos que raciocinam: série o e GPT-5 em diante (exceto as variantes `-chat`). */
declare function openaiSupportsReasoning(id: string): boolean;
declare function toOpenaiModel(raw: OpenaiModelRaw): AiModelDto;
declare function listOpenaiModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelos de embedding (`text-embedding-…`), para o Engramind. Sem variantes. */
declare function listOpenaiEmbeddingModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
declare function createOpenaiProvider(): Promise<{
    provider: OpenAIProvider;
    currentKeyId: () => string;
}>;

export { createOpenaiProvider, isOpenaiTextModel, listOpenaiEmbeddingModels, listOpenaiModels, openaiSupportsReasoning, toOpenaiModel };
