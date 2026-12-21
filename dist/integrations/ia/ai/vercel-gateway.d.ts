import type { GatewayProvider } from "@ai-sdk/gateway";
import type { LanguageModel } from "ai";
import { type AiProviderKey } from "./api-keys";
import type { AiModelDto } from "./providers";
import { type VercelGatewayCreditsDto } from "./vercel-gateway-models";
/** Catálogo do Gateway (só modelos de linguagem). A lista é pública: a chave vai junto, mas não prova nada. */
export declare function listVercelGatewayModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelos de decisão do Gateway (`type: "evaluation"`, OPE-268), com limites e preço da lista. */
export declare function listVercelGatewayDecisionModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Saldo e total usado da conta (USD) de uma chave (ou do rodízio). Exige chave válida e não consome crédito. */
export declare function getVercelGatewayCredits(signal?: AbortSignal, key?: AiProviderKey): Promise<{
    balance: number | null;
    totalUsed: number | null;
}>;
/**
 * Saldo e total usado somando TODAS as chaves cadastradas (em uso ou não). A chave que falha fica fora da soma e
 * aparece em `keys.failures`; todas falhando → erro. Duas chaves do mesmo time devolvem o mesmo saldo e são somadas
 * em dobro (a resposta não permite distinguir).
 */
export declare function getVercelGatewayCreditsTotal(signal?: AbortSignal): Promise<VercelGatewayCreditsDto>;
/** Confere a chave pelos créditos: a lista de modelos é pública e não prova nada. `key` confere só aquela chave. */
export declare function verifyVercelGatewayKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void>;
/** Modelo pronto para a AI SDK, com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export declare function createVercelGatewayModel(modelId: string): Promise<{
    model: LanguageModel;
    currentKeyId: () => string;
}>;
/** Modelo de decisão (OPE-268) com o rodízio das chaves em uso. */
export declare function createVercelGatewayDecisionModel(modelId: string): Promise<{
    model: ReturnType<GatewayProvider["decisionModel"]>;
    currentKeyId: () => string;
}>;
