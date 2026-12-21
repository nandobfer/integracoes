import type { AiStepCost } from "./provider-cost";
import { type AiModelDto } from "./providers";
/**
 * Vercel AI Gateway (módulo PURO, OPE-230; formato do Zaturno): converte a lista `GET /v1/models` do Gateway em
 * modelos do app e lê o custo cobrado que o Gateway informa em cada passo (`providerMetadata.gateway.cost`).
 */
export { VERCEL_GATEWAY_BASE_URL, VERCEL_GATEWAY_CREDITS_URL, VERCEL_GATEWAY_MODELS_URL } from "./endpoints";
/** Esforços de raciocínio que a AI SDK aceita (opção `reasoning`); o Gateway informa quais cada modelo usa. */
export declare const VERCEL_GATEWAY_REASONING_LEVELS: readonly ["none", "minimal", "low", "medium", "high", "xhigh"];
export type VercelGatewayReasoningLevel = (typeof VERCEL_GATEWAY_REASONING_LEVELS)[number];
export declare function isVercelGatewayReasoningLevel(value: string): value is VercelGatewayReasoningLevel;
/** Modelo como o Gateway devolve (só os campos usados). */
export interface VercelGatewayRawModel {
    id: string;
    name?: string;
    type?: string;
    owned_by?: string;
    context_window?: number;
    reasoning_options?: {
        type?: string;
        values?: string[];
    }[];
    pricing?: {
        input?: string | number;
        output?: string | number;
        request?: string | number;
        input_tiers?: {
            cost?: string | number;
            min?: number;
            max?: number;
        }[];
    };
}
/** Só modelos de linguagem (texto): o Gateway também lista embedding, imagem, vídeo, voz etc. */
export declare function isUsableVercelGatewayModel(raw: VercelGatewayRawModel): boolean;
/** Número em USD vindo do Gateway (texto como `"0.00849"` ou número); inválido = `null`. */
export declare function parseUsd(value: unknown): number | null;
export declare function toVercelGatewayModel(raw: VercelGatewayRawModel): AiModelDto;
export declare function toVercelGatewayModels(list: readonly VercelGatewayRawModel[]): AiModelDto[];
/** Modelos de decisão do Gateway: `type: "evaluation"` na lista (OPE-268). */
export declare function isVercelGatewayDecisionModel(raw: VercelGatewayRawModel): boolean;
/**
 * Modelo de decisão do Gateway com limites e preço da própria lista (`context_window`, `pricing.input` por token e
 * `pricing.request` por chamada). O Gateway não devolve a confiança nem informa o limite de perguntas.
 */
export declare function toVercelGatewayDecisionModel(raw: VercelGatewayRawModel): AiModelDto;
export declare function toVercelGatewayDecisionModels(list: readonly VercelGatewayRawModel[]): AiModelDto[];
/**
 * Custo cobrado de um passo informado pelo Gateway (`providerMetadata.gateway.cost`, texto em USD). BYOK informa
 * `"0"`, que é custo conhecido. Sem custo (ou inválido), `null`. O custo cobrado também é o de tabela do passo.
 */
export declare function vercelGatewayStepCost(providerMetadata: unknown): AiStepCost | null;
/** `{"balance":"95.5","total_used":"4.5"}` do `/v1/credits` (números em texto). */
export declare function toVercelGatewayCredits(body: unknown): {
    balance: number | null;
    totalUsed: number | null;
};
/** Mensagens acionáveis (pt-BR, sem a chave) para os status HTTP do Gateway. */
export declare function vercelGatewayStatusMessage(status: number): string | null;
/** Saldo somado das chaves cadastradas (DTO da aba Consumo). */
export interface VercelGatewayCreditsDto {
    /** Soma dos saldos (USD) das chaves que responderam; `null` = nenhuma informou. */
    balance: number | null;
    /** Soma do total usado (USD) das chaves que responderam; `null` = nenhuma informou. */
    totalUsed: number | null;
    /** Quantas chaves entraram, quantas responderam e as que falharam (sem segredo). */
    keys: {
        total: number;
        ok: number;
        failures: {
            name: string;
            message: string;
        }[];
    };
}
