import { AiModelDto } from './providers.js';
import { AiSdkReasoningLevel } from './reasoning-levels.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/**
 * Catálogo do OpenCode Go (módulo PURO): converte a lista `GET /openai/v1/models` do gateway em
 * modelos do Opex e decide por qual API (e SDK) cada modelo é chamado.
 */
/** APIs do gateway, na ordem de preferência quando um modelo oferece mais de uma. */
declare const OPENCODE_GO_APIS: readonly ["chat-completions", "responses", "messages", "generate-content"];
type OpencodeGoApi = (typeof OPENCODE_GO_APIS)[number];
/** Base padrão de cada API (usada quando o catálogo não informa ou informa fora do gateway). */
declare const OPENCODE_GO_API_BASES: Record<OpencodeGoApi, string>;
/** Esforços de raciocínio que a AI SDK aceita (opção `reasoning`); o Go informa quais cada modelo usa. */
declare const OPENCODE_GO_REASONING_LEVELS: readonly ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
type OpencodeGoReasoningLevel = AiSdkReasoningLevel;
declare function isOpencodeGoReasoningLevel(value: string): value is OpencodeGoReasoningLevel;
/** Modelo como o gateway devolve (só os campos usados). */
interface OpencodeGoRawModel {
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
    cost?: {
        text?: {
            input?: {
                price?: number;
            };
            output?: {
                price?: number;
            };
        };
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
declare function opencodeGoMonthlyAllowances(list: readonly OpencodeGoRawModel[], product: string): Map<string, number | null>;
interface OpencodeGoRoute {
    api: OpencodeGoApi;
    baseURL: string;
}
/** API e base de um modelo. Base fora do gateway do Go é ignorada: a chave nunca vai para outro host. */
declare function opencodeGoRoute(raw: OpencodeGoRawModel | undefined): OpencodeGoRoute;
/** Modelo utilizável pelo Opex: de texto e numa das APIs suportadas. */
declare function isUsableOpencodeGoModel(raw: OpencodeGoRawModel): boolean;
declare function toOpencodeGoModel(raw: OpencodeGoRawModel): AiModelDto;
declare function toOpencodeGoModels(list: readonly OpencodeGoRawModel[]): AiModelDto[];

export { OPENCODE_GO_APIS, OPENCODE_GO_API_BASES, OPENCODE_GO_REASONING_LEVELS, type OpencodeGoApi, type OpencodeGoRawModel, type OpencodeGoReasoningLevel, type OpencodeGoRoute, isOpencodeGoReasoningLevel, isUsableOpencodeGoModel, opencodeGoMonthlyAllowances, opencodeGoRoute, toOpencodeGoModel, toOpencodeGoModels };
