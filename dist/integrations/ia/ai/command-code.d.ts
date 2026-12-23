import type { LanguageModel } from "ai";
import { type AiProviderKey } from "./api-keys";
import { commandCodeStatusMessage } from "./command-code-errors";
import { type CommandCodeRawModel } from "./command-code-models";
import { COMMAND_CODE_API_URL } from "./endpoints";
import type { AiModelDto } from "./providers";
/**
 * Command Code — SOMENTE servidor (OPE-190). Inferência pela Provider API (`/provider/v1`) com a chave do Studio,
 * em rodízio com troca em falha. Cada modelo é chamado pela API que o catálogo declara (Chat Completions,
 * Responses ou Messages), com a SDK correspondente da Vercel AI SDK. As respostas não informam custo.
 */
export { COMMAND_CODE_API_URL, commandCodeStatusMessage };
/** Limite da consulta ao catálogo no caminho da geração: catálogo lento não segura o turno. */
export declare const COMMAND_CODE_CATALOG_TIMEOUT_MS = 5000;
/** Modelo que não existe: a autenticação é conferida antes do modelo (401 = chave recusada), sem gerar nada. */
export declare const COMMAND_CODE_PROBE_MODEL = "__opex_probe__";
/** Cabeçalho exigido pela Provider API nos planos GOAT, Pro e Max: um valor estável por conversa (sem ele, 400 `session_id_required`). */
export declare const COMMAND_CODE_SESSION_HEADER = "CommandCode-Session-Id";
/** Id da conversa no formato aceito (ASCII imprimível, até 256): fora dele, vai o SHA-256, que continua estável; vazio = um id novo. */
export declare function commandCodeSessionId(session?: string | null): string;
export declare function clearCommandCodeCatalogCache(): void;
export declare function listCommandCodeModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/**
 * Preços do catálogo por modelo, para o custo de tabela (OPE-203): mesmo prazo e mesma cópia anterior da geração;
 * `null` quando o catálogo não respondeu e não há cópia. Cancelamento de quem pediu propaga.
 */
export declare function commandCodePricingCatalog(signal?: AbortSignal): Promise<{
    pricing: Record<string, NonNullable<CommandCodeRawModel["pricing"]>>;
    at: string;
} | null>;
/** Tipos de entrada do modelo pelo catálogo (cache); `null` quando o catálogo não respondeu. */
export declare function commandCodeModelInputs(modelId: string, signal?: AbortSignal): Promise<string[] | null>;
/**
 * Confirma a chave (o catálogo é público e não prova nada): um pedido a um modelo inexistente volta 401 com chave
 * inválida e 403 `upgrade_required` com plano sem API (Go); outra resposta = chave aceita, sem gerar nada. Sem
 * `key`, as chaves em uso giram e trocam em falha; com `key`, confere só aquela.
 */
export declare function verifyCommandCodeKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void>;
export interface CommandCodeModel {
    model: LanguageModel;
    /** Chave do chaveiro que respondeu por último na geração: o consumo é atribuído a ela (`apiKeyId` dos logs). */
    currentKeyId: () => string;
}
/**
 * Modelo pronto para a AI SDK, pela API que o catálogo declara para ele (Chat Completions sem catálogo). `session` é o
 * id estável da conversa (`CommandCode-Session-Id`: exigência da API e cache de prompt); sem ele, cada geração ganha um id novo.
 */
export declare function createCommandCodeModel(modelId: string, options?: {
    session?: string | null;
    signal?: AbortSignal;
}): Promise<CommandCodeModel>;
