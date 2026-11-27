import { DeepSeekProvider } from '@ai-sdk/deepseek';
import { AiModelDto } from './providers.js';
import { AiProviderKey } from './api-keys.js';
export { DEEPSEEK_API_URL } from './endpoints.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

/** `deepseek-chat` é o alias sem raciocínio; os demais modelos raciocinam. */
declare function deepseekSupportsReasoning(id: string): boolean;
declare function toDeepseekModel(raw: {
    id: string;
}): AiModelDto;
/** Modelos; as chaves em uso giram e trocam em falha (OPE-179). `key` confere só aquela chave. */
declare function listDeepseekModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
declare function createDeepseekProvider(): Promise<{
    provider: DeepSeekProvider;
    currentKeyId: () => string;
}>;

export { createDeepseekProvider, deepseekSupportsReasoning, listDeepseekModels, toDeepseekModel };
