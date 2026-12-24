import type { AiModelDto } from "./providers";
import { type AiSdkReasoningLevel } from "./reasoning-levels";
/**
 * Catálogo do OpenCode Go (módulo PURO): converte a lista `GET /openai/v1/models` do gateway em
 * modelos do Opex e decide por qual API (e SDK) cada modelo é chamado.
 */
/** APIs do gateway, na ordem de preferência quando um modelo oferece mais de uma. */
export declare const OPENCODE_GO_APIS: readonly ["chat-completions", "responses", "messages", "generate-content"];
export type OpencodeGoApi = (typeof OPENCODE_GO_APIS)[number];
/** Base padrão de cada API (usada quando o catálogo não informa ou informa fora do gateway). */
export declare const OPENCODE_GO_API_BASES: Record<OpencodeGoApi, string>;
/** Esforços de raciocínio que a AI SDK aceita (opção `reasoning`); o Go informa quais cada modelo usa. */
export declare const OPENCODE_GO_REASONING_LEVELS: readonly ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
export type OpencodeGoReasoningLevel = AiSdkReasoningLevel;
export declare function isOpencodeGoReasoningLevel(value: string): value is OpencodeGoReasoningLevel;
interface OpencodeGoRate {
    price?: number;
    /** Leitura e escrita; a escrita pode variar pela duração (`{ "5m": …, "1h": … }`). */
    cache?: unknown;
    overrides?: {
        price?: number;
        cache?: unknown;
    }[];
}
/** Modelo como o gateway devolve (só os campos usados). */
export interface OpencodeGoRawModel {
    id: string;
    name?: string;
    type?: string;
    canonical_id?: string;
    modalities?: {
        input?: string[];
    };
    capabilities?: {
        reasoning?: {
            supported?: boolean;
            effort?: string[];
        };
    };
    limit?: {
        context?: number;
    };
    /** US$ por 1M de tokens; `overrides` = faixas de contexto e `multipliers` = horários com preço maior. */
    cost?: {
        text?: {
            input?: OpencodeGoRate;
            output?: OpencodeGoRate;
        };
        multipliers?: {
            factor?: number;
        }[];
    };
    api?: Partial<Record<string, {
        base_url?: string;
    }>>;
    /** Cota mensal do modelo por plano (`go`, `go-plus`…), em US$ de custo real; `null` nos gratuitos. */
    go?: {
        monthly_usage?: Partial<Record<string, number>> | null;
    };
}
/**
 * Cota mensal de cada modelo no plano (`go.monthly_usage[plano]`): é a tabela que o medidor da assinatura
 * usa para normalizar o custo por modelo. Modelo sem cota no plano fica `null` (gratuito ou fora do plano).
 */
export declare function opencodeGoMonthlyAllowances(list: readonly OpencodeGoRawModel[], product: string): Map<string, number | null>;
/**
 * Custo máximo de uma chamada (US$): a maior tarifa do catálogo (faixas de contexto, escrita de cache e horário de pico) sobre
 * toda a entrada e a saída. `null` = o catálogo não informa o preço.
 */
export declare function opencodeGoWorstCostUsd(raw: OpencodeGoRawModel | undefined, inputTokens: number, outputTokens: number): number | null;
export interface OpencodeGoRoute {
    api: OpencodeGoApi;
    baseURL: string;
}
/** API e base de um modelo. Base fora do gateway do Go é ignorada: a chave nunca vai para outro host. */
export declare function opencodeGoRoute(raw: OpencodeGoRawModel | undefined): OpencodeGoRoute;
/** Modelo utilizável pelo Opex: de texto e numa das APIs suportadas. */
export declare function isUsableOpencodeGoModel(raw: OpencodeGoRawModel): boolean;
export declare function toOpencodeGoModel(raw: OpencodeGoRawModel): AiModelDto;
export declare function toOpencodeGoModels(list: readonly OpencodeGoRawModel[]): AiModelDto[];
export {};
