import type { AiDecisionCapabilities, AiModelDto } from "./providers";
/**
 * Modelos de decisão (módulo PURO, OPE-268): capacidades, limites e preço de cada modelo que responde perguntas
 * tipadas (sim/não, nota, escolha) com probabilidade, sem gerar texto. Só entra aqui o que foi comprovado, com a fonte
 * e a data da verificação; limite desconhecido fica `null`, nunca um valor inventado.
 */
export interface AiDecisionModelSpec extends AiDecisionCapabilities {
    id: string;
    name: string;
    /** De onde vieram os limites e o preço, e quando foram conferidos. */
    source: string;
}
/** Gemini (Decisions API, `POST v1beta/decisions`, `@ai-sdk/google` ≥ 4.0.118). */
export declare const GEMINI_DECISION_MODELS: readonly AiDecisionModelSpec[];
/** OpenAI (`POST v1/decisions`). O mesmo id também é modelo de texto: a modalidade vai marcada na escolha. */
export declare const OPENAI_DECISION_MODELS: readonly AiDecisionModelSpec[];
/**
 * JEV (TypeSafe, `POST v1/systemone`): os modelos vêm da API; os limites valem para todos (docs.typesafe.ai/models,
 * conferido em 2026-12-22): 64 mil tokens por requisição e 32 mil para o estado + uma pergunta.
 */
export declare const JEV_DECISION_CAPABILITIES: {
    maxInputTokens: number;
    maxQuestionTokens: number;
    maxQuestions: null;
    questionTypes: ("noul" | "score" | "choice")[];
    confidence: true;
    inputPricePerMillionUsd: number;
    requestPriceUsd: null;
};
/** Modelo de decisão no formato do catálogo. */
export declare function toDecisionModel(spec: AiDecisionModelSpec): AiModelDto;
/**
 * Modelos de decisão de um provedor com lista fixa: se a API de modelos do provedor listar algum deles, vale a
 * interseção; se não listar nenhum (a API de modelos não traz os de decisão), vale a tabela.
 */
export declare function decisionModelsFrom(table: readonly AiDecisionModelSpec[], listedIds: readonly string[]): AiModelDto[];
/** Preço por milhão de tokens a partir do preço por token do Gateway (texto como `"0.0000001"`). */
export declare function perMillion(value: number | null): number | null;
/** Preço por milhão aplicado a uma entrada: a faixa de maior `minTokens` alcançada ou, sem faixas, o preço base. */
export declare function inputPricePerMillionFor(capabilities: Pick<AiDecisionCapabilities, "inputPricePerMillionUsd" | "inputPriceTiers">, inputTokens: number): number | null;
/** Custo de uma chamada de decisão: tokens de entrada × preço por milhão (da faixa) + preço por requisição (a saída é grátis). */
export declare function decisionCostUsd(capabilities: Pick<AiDecisionCapabilities, "inputPricePerMillionUsd" | "inputPriceTiers" | "requestPriceUsd">, inputTokens: number | null): number | null;
/** Estimativa grosseira de tokens de um texto (4 caracteres por token), só para barrar estado acima do limite. */
export declare const estimateTokens: (text: string) => number;
