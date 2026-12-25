import type { LanguageModel } from "ai";
import { type AiProviderKey } from "./api-keys";
import { opencodeGoStatusMessage } from "./opencode-go-errors";
import { OPENCODE_GO_API_URL } from "./endpoints";
import { type OpencodeGoRawModel } from "./opencode-go-models";
import { type AiStepCost } from "./provider-cost";
import type { AiModelDto } from "./providers";
/**
 * OpenCode Go — SOMENTE servidor. Inferência pela API do gateway do Go com a chave da assinatura
 * (`oc_sk_…`), sem sessão do OpenCode no host. Cada modelo é chamado pela API que o catálogo do Go
 * declara (Chat Completions, Responses, Messages ou Generate Content), com a SDK correspondente da
 * Vercel AI SDK, o `x-opencode-session` estável por conversa e o `User-Agent` do Opex.
 */
export { OPENCODE_GO_API_URL, opencodeGoStatusMessage };
/** Limite da consulta ao catálogo no caminho da geração: catálogo lento não segura o turno. */
export declare const OPENCODE_GO_CATALOG_TIMEOUT_MS = 5000;
/** Modelo que não existe: o Go valida a chave antes do modelo (401 = chave recusada, 400 = chave aceita), sem gerar nada. */
export declare const OPENCODE_GO_PROBE_MODEL = "__opex_probe__";
export declare function clearOpencodeGoCatalogCache(): void;
export declare function listOpencodeGoModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/**
 * Cota mensal de cada modelo no plano da assinatura (`go`, `go-plus`…), do catálogo em cache. `apiKey` é a chave
 * já resolvida pelo chamador (a do filtro), para não depender de haver chave em uso.
 */
export declare function opencodeGoAllowances(product: string, options?: {
    apiKey?: string;
    signal?: AbortSignal;
}): Promise<Map<string, number | null>>;
/** Modelo como está no catálogo agora, sem a cópia em memória. */
export declare function opencodeGoCatalogModel(modelId: string, options: {
    apiKey: string;
    signal?: AbortSignal;
}): Promise<OpencodeGoRawModel | undefined>;
/** Tipos de entrada do modelo pelo catálogo (cache); `null` quando o catálogo não respondeu. */
export declare function opencodeGoModelInputs(modelId: string, signal?: AbortSignal): Promise<string[] | null>;
/**
 * Confirma a chave (a lista de modelos é pública e não prova nada): um pedido a um modelo inexistente
 * volta 401 com chave inválida e 400 com chave aceita, sem consumir a cota. Sem `key`, as chaves em uso giram e
 * trocam em falha; com `key`, confere só aquela (teste por chave, OPE-179).
 */
export declare function verifyOpencodeGoKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void>;
/** Medidor do custo das respostas do Go numa geração (lido a cada passo ou no fim). */
export interface OpencodeGoMeter {
    /** Custo acumulado desde a última leitura (e zera). */
    take(): AiStepCost | null;
}
export interface OpencodeGoModel {
    model: LanguageModel;
    meter: OpencodeGoMeter;
    /** Chave do chaveiro que respondeu por último na geração: o consumo é atribuído a ela (`apiKeyId` dos logs). */
    currentKeyId: () => string;
}
/**
 * Modelo pronto para a AI SDK. `session` é o id estável da conversa (`x-opencode-session`: roteamento
 * e cache de prompt do Go); sem ele, cada geração ganha um id novo. `apiKeyId` fixa a chave, sem rodízio;
 * `credential` exige também o mesmo segredo (o de `checkOpencodeGoStep`).
 */
export declare function createOpencodeGoModel(modelId: string, options?: {
    session?: string | null;
    signal?: AbortSignal;
    apiKeyId?: string | null;
    credential?: string | null;
}): Promise<OpencodeGoModel>;
