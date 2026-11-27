import { LanguageModel } from 'ai';
import { AiProviderKey } from './api-keys.js';
export { opencodeGoStatusMessage } from './opencode-go-errors.js';
export { OPENCODE_GO_API_URL } from './endpoints.js';
import { AiStepCost } from './provider-cost.js';
import { AiModelDto } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import './errors.js';
import './key-rotation.js';

/** Limite da consulta ao catálogo no caminho da geração: catálogo lento não segura o turno. */
declare const OPENCODE_GO_CATALOG_TIMEOUT_MS = 5000;
/** Modelo que não existe: o Go valida a chave antes do modelo (401 = chave recusada, 400 = chave aceita), sem gerar nada. */
declare const OPENCODE_GO_PROBE_MODEL = "__opex_probe__";
declare function clearOpencodeGoCatalogCache(): void;
declare function listOpencodeGoModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/**
 * Cota mensal de cada modelo no plano da assinatura (`go`, `go-plus`…), do catálogo em cache. `apiKey` é a chave
 * já resolvida pelo chamador (a do filtro), para não depender de haver chave em uso.
 */
declare function opencodeGoAllowances(product: string, options?: {
    apiKey?: string;
    signal?: AbortSignal;
}): Promise<Map<string, number | null>>;
/** Tipos de entrada do modelo pelo catálogo (cache); `null` quando o catálogo não respondeu. */
declare function opencodeGoModelInputs(modelId: string, signal?: AbortSignal): Promise<string[] | null>;
/**
 * Confirma a chave (a lista de modelos é pública e não prova nada): um pedido a um modelo inexistente
 * volta 401 com chave inválida e 400 com chave aceita, sem consumir a cota. Sem `key`, as chaves em uso giram e
 * trocam em falha; com `key`, confere só aquela (teste por chave, OPE-179).
 */
declare function verifyOpencodeGoKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void>;
/** Medidor do custo das respostas do Go numa geração (lido a cada passo ou no fim). */
interface OpencodeGoMeter {
    /** Custo acumulado desde a última leitura (e zera). */
    take(): AiStepCost | null;
}
interface OpencodeGoModel {
    model: LanguageModel;
    meter: OpencodeGoMeter;
    /** Chave do chaveiro que respondeu por último na geração: o consumo é atribuído a ela (`apiKeyId` dos logs). */
    currentKeyId: () => string;
}
/**
 * Modelo pronto para a AI SDK. `session` é o id estável da conversa (`x-opencode-session`: roteamento
 * e cache de prompt do Go); sem ele, cada geração ganha um id novo.
 */
declare function createOpencodeGoModel(modelId: string, options?: {
    session?: string | null;
    signal?: AbortSignal;
}): Promise<OpencodeGoModel>;

export { OPENCODE_GO_CATALOG_TIMEOUT_MS, OPENCODE_GO_PROBE_MODEL, type OpencodeGoMeter, type OpencodeGoModel, clearOpencodeGoCatalogCache, createOpencodeGoModel, listOpencodeGoModels, opencodeGoAllowances, opencodeGoModelInputs, verifyOpencodeGoKey };
