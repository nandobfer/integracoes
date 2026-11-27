import type { AiModelDto } from "./providers";
import type { CommandCodePricing } from "./pricing/command-code";
/**
 * Catálogo do Command Code (módulo PURO, OPE-190): une `GET /provider/v1/models` (rotas por modelo) e
 * `GET /provider/v1/models?view=client` (esforços, tipos de entrada, preços e grupo), ambos públicos, e decide por
 * qual API (e SDK) cada modelo é chamado. A base é sempre a constante oficial: a chave nunca vai a outro host.
 */
/** APIs do Provider API, na ordem de preferência quando um modelo oferece mais de uma. */
export declare const COMMAND_CODE_APIS: readonly ["chat-completions", "responses", "messages"];
export type CommandCodeApi = (typeof COMMAND_CODE_APIS)[number];
/** Modelo de `/models` (rotas). */
export interface CommandCodeRoutingModel {
    id: string;
    name?: string;
    context_length?: number;
    supported_endpoints?: string[];
}
/** Modelo de `/models?view=client` (capacidades). */
export interface CommandCodeClientModel {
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
export interface CommandCodeRawModel {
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
export declare function joinCommandCodeCatalog(routing: readonly CommandCodeRoutingModel[], client: readonly CommandCodeClientModel[]): CommandCodeRawModel[];
export interface CommandCodeRoute {
    api: CommandCodeApi;
    baseURL: string;
}
/** API de um modelo (Chat Completions sem catálogo). A base é sempre a oficial. */
export declare function commandCodeRoute(raw: Pick<CommandCodeRawModel, "id" | "endpoints"> | undefined): CommandCodeRoute;
/** Utilizável pelo Opex: atende alguma das três APIs de texto (o `typesafe/jev`, só em `/systemone`, sai). */
export declare function isUsableCommandCodeModel(raw: CommandCodeRawModel): boolean;
export declare function toCommandCodeModel(raw: CommandCodeRawModel): AiModelDto;
export declare function toCommandCodeModels(list: readonly CommandCodeRawModel[]): AiModelDto[];
