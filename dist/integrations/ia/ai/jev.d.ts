import type { AiModelDto } from "./providers";
import { type AiProviderKey } from "./api-keys";
import { type JevUsageContext } from "./record-jev-usage";
/**
 * JEV (TypeSafe) — SOMENTE servidor.
 *
 * O JEV é um modelo "System One" de **decisão estruturada**: a API `POST /v1/systemone` recebe um
 * estado (`state`) e perguntas tipadas (`questions`) e devolve respostas estruturadas (`answers`),
 * sem geração de texto. Cada avaliação registra tokens e custo uma única vez, no servidor.
 */
export declare const JEV_API_URL = "https://api.typesafe.ai/v1";
interface JevModelRaw {
    name: string;
    description?: string;
    release_date?: string;
}
export declare function toJevModel(raw: JevModelRaw): AiModelDto;
/**
 * Modelos e aliases aceitos no campo `model` (`jev-latest`, `jev-preview`, ...). As chaves em uso giram e
 * trocam em falha (OPE-179); `key` confere só aquela chave.
 */
export declare function listJevModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Critério de uma questão `noul` (o que conta como sim e como não). */
export interface JevNoulCriteria {
    true: string;
    false: string;
}
/** Questão tipada enviada ao JEV (`/v1/systemone`). */
export type JevQuestion = {
    type: "noul";
    instructions: string;
    criteria?: JevNoulCriteria;
} | {
    type: "choice";
    instructions: string;
    criteria: Record<string, string>;
} | {
    type: "score";
    instructions: string;
    criteria: string[];
};
export interface JevNoulAnswer {
    type: "noul";
    noul: number;
}
export interface JevChoiceAnswer {
    type: "choice";
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
}
export interface JevScoreAnswer {
    type: "score";
    score: number;
    confidence: number;
    legend: Record<string, unknown>;
    probabilities: Record<string, number>;
}
export type JevAnswer = JevNoulAnswer | JevChoiceAnswer | JevScoreAnswer;
export interface JevResponse {
    model?: string;
    answers?: Record<string, JevAnswer>;
    usage?: {
        input_tokens?: number;
        output_tokens?: number;
    };
    /** Chave que respondeu (preenchida pela lib, OPE-268; não vem da API). */
    apiKeyId?: string | null;
}
export interface JevSystemOneInput {
    model: string;
    tracking: JevUsageContext;
    /** Estado avaliado: texto ou objeto JSON (as perguntas são julgadas contra ele). */
    state: unknown;
    questions: Record<string, JevQuestion>;
    signal?: AbortSignal;
}
/**
 * Envia `state` + `questions` tipadas e devolve as respostas (`answers`). SOMENTE servidor; nunca
 * gera texto. Erros viram `AiProviderError` com mensagem acionável em pt-BR.
 */
export declare function askJevSystemOne(input: JevSystemOneInput): Promise<JevResponse>;
export {};
