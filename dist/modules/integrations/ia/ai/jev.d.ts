import { AiModelDto } from './providers.js';
import { AiProviderKey } from './api-keys.js';
import { JevUsageContext } from './record-jev-usage.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

/**
 * JEV (TypeSafe) — SOMENTE servidor.
 *
 * O JEV é um modelo "System One" de **decisão estruturada**: a API `POST /v1/systemone` recebe um
 * estado (`state`) e perguntas tipadas (`questions`) e devolve respostas estruturadas (`answers`),
 * sem geração de texto. Cada avaliação registra tokens e custo uma única vez, no servidor.
 */
declare const JEV_API_URL = "https://api.typesafe.ai/v1";
interface JevModelRaw {
    name: string;
    description?: string;
    release_date?: string;
}
declare function toJevModel(raw: JevModelRaw): AiModelDto;
/**
 * Modelos e aliases aceitos no campo `model` (`jev-latest`, `jev-preview`, ...). As chaves em uso giram e
 * trocam em falha (OPE-179); `key` confere só aquela chave.
 */
declare function listJevModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Critério de uma questão `noul` (o que conta como sim e como não). */
interface JevNoulCriteria {
    true: string;
    false: string;
}
/** Questão tipada enviada ao JEV (`/v1/systemone`). */
type JevQuestion = {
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
interface JevNoulAnswer {
    type: "noul";
    noul: number;
}
interface JevChoiceAnswer {
    type: "choice";
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
}
interface JevScoreAnswer {
    type: "score";
    score: number;
    confidence: number;
    legend: Record<string, unknown>;
    probabilities: Record<string, number>;
}
type JevAnswer = JevNoulAnswer | JevChoiceAnswer | JevScoreAnswer;
interface JevResponse {
    model?: string;
    answers?: Record<string, JevAnswer>;
    usage?: {
        input_tokens?: number;
        output_tokens?: number;
    };
}
interface JevSystemOneInput {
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
declare function askJevSystemOne(input: JevSystemOneInput): Promise<JevResponse>;

export { JEV_API_URL, type JevAnswer, type JevChoiceAnswer, type JevNoulAnswer, type JevNoulCriteria, type JevQuestion, type JevResponse, type JevScoreAnswer, type JevSystemOneInput, askJevSystemOne, listJevModels, toJevModel };
