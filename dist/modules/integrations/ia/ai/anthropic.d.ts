import { AnthropicProvider } from '@ai-sdk/anthropic';
import { AiModelDto } from './providers.js';
import { AiProviderKey } from './api-keys.js';
export { ANTHROPIC_API_URL } from './endpoints.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

interface AnthropicModelRaw {
    id: string;
    display_name?: string;
    created_at?: string;
    max_input_tokens?: number;
}
/** Os Claude 3.x anteriores ao 3.7 não raciocinam (sem extended thinking). */
declare function anthropicSupportsReasoning(id: string): boolean;
declare function toAnthropicModel(raw: AnthropicModelRaw): AiModelDto;
/**
 * Modelos da conta, do mais novo para o mais antigo. As chaves em uso giram e trocam em falha
 * (OPE-179); a que respondeu a primeira página segue nas demais. `key` confere só aquela chave.
 */
declare function listAnthropicModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
declare function createAnthropicProvider(): Promise<{
    provider: AnthropicProvider;
    currentKeyId: () => string;
}>;

export { anthropicSupportsReasoning, createAnthropicProvider, listAnthropicModels, toAnthropicModel };
