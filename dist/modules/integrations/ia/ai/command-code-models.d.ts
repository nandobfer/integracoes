import { AiModelDto } from './providers.js';
import { CommandCodePricing } from './pricing/command-code.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './pricing/types.js';

/**
 * Catálogo do Command Code (módulo PURO, OPE-190): une `GET /provider/v1/models` (rotas por modelo) e
 * `GET /provider/v1/models?view=client` (esforços, tipos de entrada, preços e grupo), ambos públicos, e decide por
 * qual API (e SDK) cada modelo é chamado. A base é sempre a constante oficial: a chave nunca vai a outro host.
 */
/** APIs do Provider API, na ordem de preferência quando um modelo oferece mais de uma. */
declare const COMMAND_CODE_APIS: readonly ["chat-completions", "responses", "messages"];
type CommandCodeApi = (typeof COMMAND_CODE_APIS)[number];
/** Modelo de `/models` (rotas). */
interface CommandCodeRoutingModel {
    id: string;
    name?: string;
    context_length?: number;
    supported_endpoints?: string[];
}
/** Modelo de `/models?view=client` (capacidades). */
interface CommandCodeClientModel {
    id: string;
    name?: string;
    context_length?: number;
    display?: {
        group?: string | null;
        label?: string | null;
    } | null;
    inputModalities?: string[];
    reasoningEfforts?: string[];
    pricing?: CommandCodePricing | null;
}
/** Modelo do catálogo já unido pelo id. */
interface CommandCodeRawModel {
    id: string;
    name: string | null;
    contextLength: number | null;
    endpoints: string[] | null;
    group: string | null;
    inputModalities: string[] | null;
    reasoningEfforts: string[];
    inputCost: number | null;
    outputCost: number | null;
    /** Preço completo do catálogo (cache e faixas de contexto), para o custo de tabela (OPE-203). */
    pricing: CommandCodePricing | null;
}
/** Une as duas listas pelo id (a de rotas manda; um modelo só da visão de cliente entra sem rotas). */
declare function joinCommandCodeCatalog(routing: readonly CommandCodeRoutingModel[], client: readonly CommandCodeClientModel[]): CommandCodeRawModel[];
interface CommandCodeRoute {
    api: CommandCodeApi;
    baseURL: string;
}
/** API de um modelo (Chat Completions sem catálogo). A base é sempre a oficial. */
declare function commandCodeRoute(raw: Pick<CommandCodeRawModel, "id" | "endpoints"> | undefined): CommandCodeRoute;
/** Utilizável pelo Opex: atende alguma das três APIs de texto (o `typesafe/jev`, só em `/systemone`, sai). */
declare function isUsableCommandCodeModel(raw: CommandCodeRawModel): boolean;
declare function toCommandCodeModel(raw: CommandCodeRawModel): AiModelDto;
declare function toCommandCodeModels(list: readonly CommandCodeRawModel[]): AiModelDto[];

export { COMMAND_CODE_APIS, type CommandCodeApi, type CommandCodeClientModel, type CommandCodeRawModel, type CommandCodeRoute, type CommandCodeRoutingModel, commandCodeRoute, isUsableCommandCodeModel, joinCommandCodeCatalog, toCommandCodeModel, toCommandCodeModels };
