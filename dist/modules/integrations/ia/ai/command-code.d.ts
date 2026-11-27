import { LanguageModel } from 'ai';
import { AiProviderKey } from './api-keys.js';
export { commandCodeStatusMessage } from './command-code-errors.js';
import { CommandCodeRawModel } from './command-code-models.js';
export { COMMAND_CODE_API_URL } from './endpoints.js';
import { AiModelDto } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';
import './pricing/command-code.js';
import './pricing/types.js';

/** Limite da consulta ao catálogo no caminho da geração: catálogo lento não segura o turno. */
declare const COMMAND_CODE_CATALOG_TIMEOUT_MS = 5000;
/** Modelo que não existe: a autenticação é conferida antes do modelo (401 = chave recusada), sem gerar nada. */
declare const COMMAND_CODE_PROBE_MODEL = "__opex_probe__";
declare function clearCommandCodeCatalogCache(): void;
declare function listCommandCodeModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/**
 * Preços do catálogo por modelo, para o custo de tabela (OPE-203): mesmo prazo e mesma cópia anterior da geração;
 * `null` quando o catálogo não respondeu e não há cópia. Cancelamento de quem pediu propaga.
 */
declare function commandCodePricingCatalog(signal?: AbortSignal): Promise<{
    pricing: Record<string, NonNullable<CommandCodeRawModel["pricing"]>>;
    at: string;
} | null>;
/** Tipos de entrada do modelo pelo catálogo (cache); `null` quando o catálogo não respondeu. */
declare function commandCodeModelInputs(modelId: string, signal?: AbortSignal): Promise<string[] | null>;
/**
 * Confirma a chave (o catálogo é público e não prova nada): um pedido a um modelo inexistente volta 401 com chave
 * inválida e 403 `upgrade_required` com plano sem API (Go); outra resposta = chave aceita, sem gerar nada. Sem
 * `key`, as chaves em uso giram e trocam em falha; com `key`, confere só aquela.
 */
declare function verifyCommandCodeKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void>;
interface CommandCodeModel {
    model: LanguageModel;
    /** Chave do chaveiro que respondeu por último na geração: o consumo é atribuído a ela (`apiKeyId` dos logs). */
    currentKeyId: () => string;
}
/** Modelo pronto para a AI SDK, pela API que o catálogo declara para ele (Chat Completions sem catálogo). */
declare function createCommandCodeModel(modelId: string, options?: {
    signal?: AbortSignal;
}): Promise<CommandCodeModel>;

export { COMMAND_CODE_CATALOG_TIMEOUT_MS, COMMAND_CODE_PROBE_MODEL, type CommandCodeModel, clearCommandCodeCatalogCache, commandCodeModelInputs, commandCodePricingCatalog, createCommandCodeModel, listCommandCodeModels, verifyCommandCodeKey };
