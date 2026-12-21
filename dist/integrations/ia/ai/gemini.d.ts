import { type GoogleProvider } from "@ai-sdk/google";
import { type AiModelDto } from "./providers";
import { type AiProviderKey } from "./api-keys";
/**
 * Google Gemini (API do Google AI Studio) — SOMENTE servidor. Lista de modelos pela REST
 * `v1beta/models`; geração pelo `@ai-sdk/google` (Vercel AI SDK).
 */
import { GEMINI_API_URL } from "./endpoints";
export { GEMINI_API_URL };
interface GeminiModelRaw {
    name: string;
    displayName?: string;
    supportedGenerationMethods?: string[];
    inputTokenLimit?: number;
    thinking?: boolean;
}
export declare function toGeminiModel(raw: GeminiModelRaw): AiModelDto;
export declare function listGeminiModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelos de embedding (`embedContent`), para o Engramind. Sem variantes. */
export declare function listGeminiEmbeddingModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Modelos de decisão (Decisions API, OPE-268): a tabela, filtrada pela lista do provedor quando ela os traz. */
export declare function listGeminiDecisionModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Cliente da AI SDK com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export declare function createGeminiProvider(): Promise<{
    provider: GoogleProvider;
    currentKeyId: () => string;
}>;
