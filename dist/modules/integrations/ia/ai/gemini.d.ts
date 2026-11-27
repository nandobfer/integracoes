import { GoogleProvider } from '@ai-sdk/google';
import { AiModelDto } from './providers.js';
import { AiProviderKey } from './api-keys.js';
export { GEMINI_API_URL } from './endpoints.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

interface GeminiModelRaw {
    name: string;
    displayName?: string;
    supportedGenerationMethods?: string[];
    inputTokenLimit?: number;
    thinking?: boolean;
}
declare function toGeminiModel(raw: GeminiModelRaw): AiModelDto;
declare function listGeminiModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelos de embedding (`embedContent`), para o Engramind. Sem variantes. */
declare function listGeminiEmbeddingModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
declare function createGeminiProvider(): Promise<{
    provider: GoogleProvider;
    currentKeyId: () => string;
}>;

export { createGeminiProvider, listGeminiEmbeddingModels, listGeminiModels, toGeminiModel };
