import type { Experimental_DecisionQuestion, Experimental_DecisionState } from "ai";
import type { JevQuestion } from "./jev";
import type { JevUsageContext } from "./record-jev-usage";
import { type AiDecisionCapabilities, type AiDecisionProviderId } from "./providers";
/**
 * Chamada única de decisão (OPE-268) — SOMENTE servidor. Recebe o modelo de decisão (`{ provider, model }`), o estado
 * e as perguntas no formato do JEV e devolve as respostas no formato do JEV, com consumo e custo da chamada. O JEV
 * segue pelo `askJevSystemOne`; Gemini, OpenAI e Vercel AI Gateway, pela `experimental_decide` da AI SDK, com o rodízio
 * das chaves em uso. Erros viram `AiProviderError` com mensagem curta em pt-BR, sem o corpo da requisição.
 */
export interface DecisionNoulAnswer {
    type: "noul";
    noul: number;
}
export interface DecisionChoiceAnswer {
    type: "choice";
    choice: string;
    /** Confiança da resposta; `null` quando o provedor não informa. */
    confidence: number | null;
    probabilities: Record<string, number>;
}
export interface DecisionScoreAnswer {
    type: "score";
    score: number;
    confidence: number | null;
    legend: Record<string, unknown>;
    probabilities: Record<string, number>;
}
export type DecisionAnswer = DecisionNoulAnswer | DecisionChoiceAnswer | DecisionScoreAnswer;
export interface DecideInput {
    provider: AiDecisionProviderId;
    model: string;
    /** Feature e assunto do consumo (os mesmos do JEV). */
    tracking: JevUsageContext;
    /** Estado avaliado: texto ou objeto JSON. */
    state: unknown;
    questions: Record<string, JevQuestion>;
    signal?: AbortSignal;
}
export interface DecideResult {
    /** Modelo que respondeu. */
    model: string;
    /** Respostas por pergunta; pergunta recusada pelo modelo fica de fora. */
    answers: Record<string, DecisionAnswer>;
    /** Perguntas recusadas (conteúdo bloqueado pelo provedor). */
    refused: string[];
    usage: {
        inputTokens: number | null;
        outputTokens: number | null;
    };
    costUsd: number | null;
    apiKeyId: string | null;
}
/** Pergunta do JEV → pergunta da AI SDK (`noul` vira `boolean`; nota e escolha mantêm os critérios). */
export declare function toSdkQuestion(question: JevQuestion): Experimental_DecisionQuestion;
/** Estado do JEV → estado da AI SDK (texto, objeto JSON ou um bloco JSON). */
export declare function toSdkState(state: unknown): Experimental_DecisionState;
interface SdkAnswer {
    type: string;
    probability?: number;
    choice?: string;
    score?: number;
    probabilities?: Record<string, number>;
}
/** Resposta da AI SDK → resposta no formato do JEV; tipo desconhecido (ex.: recusa) = `null`. */
export declare function fromSdkAnswer(id: string, answer: SdkAnswer | undefined, providerMetadata: unknown): DecisionAnswer | null;
/** Confere os limites do modelo antes de chamar; limite desconhecido (`null`) não bloqueia. */
export declare function assertDecisionLimits(capabilities: AiDecisionCapabilities | null, input: Pick<DecideInput, "state" | "questions" | "model">, label: string): void;
/** Mensagem curta (pt-BR) de um erro do provedor: classe/status e a mensagem do corpo, em uma linha de até 200 caracteres. */
export declare function decisionErrorMessage(error: unknown, label: string, gatewayStatusMessage?: (status: number) => string | null): string;
/** Capacidades do modelo: tabela (Gemini, OpenAI, JEV) ou a lista do Gateway; desconhecido = `null`. */
export declare function decisionCapabilitiesOf(provider: AiDecisionProviderId, model: string): Promise<AiDecisionCapabilities | null>;
/**
 * Faz as perguntas ao modelo de decisão e devolve as respostas no formato do JEV. O consumo é registrado por chamada
 * (JEV em `ai_usage_logs`; os demais no consumo do provedor) e o custo volta em `costUsd` para o consumidor somar.
 */
export declare function decide(input: DecideInput): Promise<DecideResult>;
export {};
