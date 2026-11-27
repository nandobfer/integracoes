import { type AnthropicProvider } from "@ai-sdk/anthropic";
import { type AiModelDto } from "./providers";
import { type AiProviderKey } from "./api-keys";
/**
 * Anthropic (Claude) — SOMENTE servidor. Lista de modelos pela REST `v1/models`; geração pelo
 * `@ai-sdk/anthropic` (Vercel AI SDK).
 */
import { ANTHROPIC_API_URL } from "./endpoints";
export { ANTHROPIC_API_URL };
interface AnthropicModelRaw {
    id: string;
    display_name?: string;
    created_at?: string;
    max_input_tokens?: number;
}
/** Os Claude 3.x anteriores ao 3.7 não raciocinam (sem extended thinking). */
export declare function anthropicSupportsReasoning(id: string): boolean;
export declare function toAnthropicModel(raw: AnthropicModelRaw): AiModelDto;
/**
 * Modelos da conta, do mais novo para o mais antigo. As chaves em uso giram e trocam em falha
 * (OPE-179); a que respondeu a primeira página segue nas demais. `key` confere só aquela chave.
 */
export declare function listAnthropicModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export declare function createAnthropicProvider(): Promise<{
    provider: AnthropicProvider;
    currentKeyId: () => string;
}>;
