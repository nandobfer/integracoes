import { type DeepSeekProvider } from "@ai-sdk/deepseek";
import { type AiModelDto } from "./providers";
import { type AiProviderKey } from "./api-keys";
/**
 * DeepSeek — SOMENTE servidor. Lista de modelos pela REST `/models`; geração pelo
 * `@ai-sdk/deepseek` (Vercel AI SDK).
 */
import { DEEPSEEK_API_URL } from "./endpoints";
export { DEEPSEEK_API_URL };
/** `deepseek-chat` é o alias sem raciocínio; os demais modelos raciocinam. */
export declare function deepseekSupportsReasoning(id: string): boolean;
export declare function toDeepseekModel(raw: {
    id: string;
}): AiModelDto;
/** Modelos; as chaves em uso giram e trocam em falha (OPE-179). `key` confere só aquela chave. */
export declare function listDeepseekModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export declare function createDeepseekProvider(): Promise<{
    provider: DeepSeekProvider;
    currentKeyId: () => string;
}>;
